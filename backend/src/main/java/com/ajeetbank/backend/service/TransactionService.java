package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.BankingDtos.*;
import com.ajeetbank.backend.entity.Account;
import com.ajeetbank.backend.entity.BankTransaction;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.enums.*;
import com.ajeetbank.backend.exception.*;
import com.ajeetbank.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private static final BigDecimal OTP_THRESHOLD = new BigDecimal("25000.00");
    private static final BigDecimal FRAUD_FLAG_THRESHOLD = new BigDecimal("50000.00");
    private static final DateTimeFormatter CSV_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;
    private final CustomerRepository customerRepository;
    private final LoanRepository loanRepository;
    private final FixedDepositRepository fdRepository;
    private final ServiceTicketRepository ticketRepository;
    private final AccountService accountService;
    private final OtpService otpService;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final AuditService auditService;

    @Transactional
    public TransactionResponse deposit(DepositWithdrawRequest req, BankUser actor) {
        Account account = accountRepository.findByIdWithLock(req.accountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + req.accountNo()));
        enforceAccountOwnerOrAdmin(account, actor);
        ensureActive(account);

        account.setBalance(account.getBalance().add(req.amount()));
        accountRepository.save(account);

        String cat = hasText(req.category()) ? req.category().toUpperCase() : "CASH";
        BankTransaction tx = recordTx(
                account, null, TransactionType.DEPOSIT, req.amount(), account.getBalance(),
                hasText(req.description()) ? req.description() : "Cash / Online Deposit", cat
        );
        notificationService.notify(account.getCustomer().getEmail(), "Amount Credited",
                "₹" + req.amount() + " deposited into A/C " + account.getAccountNo() + ". Bal: ₹" + account.getBalance(), "SUCCESS");
        auditService.log(actor.getUsername(), actor.getRole().name(), "DEPOSIT",
                "ACCOUNT", String.valueOf(account.getAccountNo()), "Deposited ₹" + req.amount());
        return mapper.toTransactionResponse(tx);
    }

    @Transactional
    public TransactionResponse withdraw(DepositWithdrawRequest req, BankUser actor) {
        Account account = accountRepository.findByIdWithLock(req.accountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + req.accountNo()));
        enforceAccountOwnerOrAdmin(account, actor);
        ensureActive(account);

        if (actor.getRole() != Role.ADMIN) {
            accountService.verifyPinWithStrikeLock(account, req.pin());
        }
        if (account.getBalance().compareTo(req.amount()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance. Available: ₹" + account.getBalance());
        }

        account.setBalance(account.getBalance().subtract(req.amount()));
        accountRepository.save(account);

        String cat = hasText(req.category()) ? req.category().toUpperCase() : "CASH";
        BankTransaction tx = recordTx(
                account, null, TransactionType.WITHDRAW, req.amount(), account.getBalance(),
                hasText(req.description()) ? req.description() : "Account Withdrawal", cat
        );
        notificationService.notify(account.getCustomer().getEmail(), "Amount Debited",
                "₹" + req.amount() + " withdrawn from A/C " + account.getAccountNo() + ". Bal: ₹" + account.getBalance(), "INFO");
        auditService.log(actor.getUsername(), actor.getRole().name(), "WITHDRAW",
                "ACCOUNT", String.valueOf(account.getAccountNo()), "Withdrew ₹" + req.amount());
        return mapper.toTransactionResponse(tx);
    }

    @Transactional
    public TransactionResponse transfer(TransferRequest req, BankUser actor) {
        if (actor.getRole() != Role.ADMIN && req.amount().compareTo(OTP_THRESHOLD) >= 0) {
            otpService.verifyOtp(actor.getUsername(), "TRANSFER", req.otp());
        }
        String cat = hasText(req.category()) ? req.category().toUpperCase() : "TRANSFER";
        return executeTransferInternal(
                req.fromAccountNo(), req.toAccountNo(), req.amount(),
                req.pin(), req.description(), cat, actor, true
        );
    }

    @Transactional
    public TransactionResponse payByUpi(UpiPayRequest req, BankUser actor) {
        Account recipient = accountRepository.findByUpiId(req.recipientUpiId().trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient UPI ID not found: " + req.recipientUpiId()));
        String desc = hasText(req.description()) ? req.description() : "UPI Pay to " + recipient.getUpiId();
        return executeTransferInternal(
                req.fromAccountNo(), recipient.getAccountNo(), req.amount(),
                req.pin(), desc, "UPI", actor, true
        );
    }

    @Transactional
    public TransactionResponse executeTransferInternal(Long fromAccNo, Long toAccNo, BigDecimal amount,
                                                       String pin, String description, String category,
                                                       BankUser actor, boolean verifyPin) {
        if (fromAccNo.equals(toAccNo)) {
            throw new BadRequestException("Sender and receiver account numbers cannot be the same.");
        }

        long firstLockId = Math.min(fromAccNo, toAccNo);
        long secondLockId = Math.max(fromAccNo, toAccNo);

        Account first = accountRepository.findByIdWithLock(firstLockId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + firstLockId));
        Account second = accountRepository.findByIdWithLock(secondLockId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + secondLockId));

        Account fromAccount = fromAccNo.equals(firstLockId) ? first : second;
        Account toAccount = toAccNo.equals(firstLockId) ? first : second;

        if (actor != null) {
            enforceAccountOwnerOrAdmin(fromAccount, actor);
        }
        ensureActive(fromAccount);
        ensureActive(toAccount);

        if (verifyPin) {
            accountService.verifyPinWithStrikeLock(fromAccount, pin);
        }

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        BigDecimal todayTransferred = transactionRepository.sumAmountSince(
                fromAccount.getAccountNo(),
                List.of(TransactionType.TRANSFER_OUT, TransactionType.WITHDRAW),
                startOfDay
        );
        if (todayTransferred.add(amount).compareTo(fromAccount.getDailyTransferLimit()) > 0) {
            throw new BadRequestException("Daily limit of ₹" + fromAccount.getDailyTransferLimit() + " exceeded.");
        }

        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new InsufficientBalanceException("Insufficient balance in sender account. Available: ₹" + fromAccount.getBalance());
        }

        fromAccount.setBalance(fromAccount.getBalance().subtract(amount));
        toAccount.setBalance(toAccount.getBalance().add(amount));
        accountRepository.save(fromAccount);
        accountRepository.save(toAccount);

        String baseDesc = hasText(description) ? description : "Fund Transfer";
        BankTransaction debitTx = recordTx(
                fromAccount, toAccount.getAccountNo(), TransactionType.TRANSFER_OUT,
                amount, fromAccount.getBalance(),
                baseDesc + " to A/C " + toAccount.getAccountNo(), category
        );
        recordTx(
                toAccount, fromAccount.getAccountNo(), TransactionType.TRANSFER_IN,
                amount, toAccount.getBalance(),
                baseDesc + " from A/C " + fromAccount.getAccountNo(), category
        );

        notificationService.notify(fromAccount.getCustomer().getEmail(), "Transfer Sent",
                "₹" + amount + " sent to A/C " + toAccount.getAccountNo() + ". Bal: ₹" + fromAccount.getBalance(), "INFO");
        notificationService.notify(toAccount.getCustomer().getEmail(), "Money Received",
                "₹" + amount + " received from A/C " + fromAccount.getAccountNo() + ". Bal: ₹" + toAccount.getBalance(), "SUCCESS");

        String actorName = actor != null ? actor.getUsername() : "SYSTEM_SCHEDULER";
        String actorRole = actor != null ? actor.getRole().name() : "SYSTEM";
        auditService.log(actorName, actorRole, "TRANSFER",
                "ACCOUNT", String.valueOf(fromAccount.getAccountNo()),
                "Transferred ₹" + amount + " to " + toAccount.getAccountNo() + " [" + category + "]");

        return mapper.toTransactionResponse(debitTx);
    }

    public List<TransactionResponse> getFilteredTransactions(Long accountNo, String category, LocalDate fromDate, LocalDate toDate, BankUser actor) {
        List<BankTransaction> base;
        if (accountNo != null) {
            Account account = accountRepository.findById(accountNo)
                    .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNo));
            enforceAccountOwnerOrAdmin(account, actor);
            base = transactionRepository.findByAccountAccountNoOrderByTransactionTimeDesc(accountNo);
        } else if (actor.getRole() == Role.ADMIN) {
            base = transactionRepository.findTop50ByOrderByTransactionTimeDesc();
        } else {
            base = transactionRepository.findByAccountCustomerCustomerIdOrderByTransactionTimeDesc(
                    actor.getCustomer().getCustomerId());
        }

        return base.stream()
                .filter(t -> !hasText(category) || category.equalsIgnoreCase(t.getCategory()))
                .filter(t -> fromDate == null || !t.getTransactionTime().toLocalDate().isBefore(fromDate))
                .filter(t -> toDate == null || !t.getTransactionTime().toLocalDate().isAfter(toDate))
                .map(mapper::toTransactionResponse)
                .toList();
    }

    public byte[] generateCsvStatement(Long accountNo, BankUser actor) {
        List<TransactionResponse> rows = getFilteredTransactions(accountNo, null, null, null, actor);
        StringBuilder sb = new StringBuilder("ReferenceNo,AccountNo,Type,Category,Amount,BalanceAfter,Description,Flagged,Status,Timestamp\n");
        for (TransactionResponse r : rows) {
            String desc = r.description() != null ? r.description().replace("\"", "\"\"") : "";
            sb.append(r.referenceNo()).append(',')
              .append(r.accountNo()).append(',')
              .append(r.transactionType()).append(',')
              .append(r.category() != null ? r.category() : "GENERAL").append(',')
              .append(r.amount()).append(',')
              .append(r.balanceAfter()).append(',')
              .append('"').append(desc).append('"').append(',')
              .append(r.flagged()).append(',')
              .append(r.status()).append(',')
              .append(r.transactionTime().format(CSV_FMT)).append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    public List<TransactionResponse> getFlaggedTransactions() {
        return transactionRepository.findByFlaggedTrueOrderByTransactionTimeDesc()
                .stream().map(mapper::toTransactionResponse).toList();
    }

    @Transactional
    public TransactionResponse clearFlag(Long txId, String adminUsername) {
        BankTransaction tx = transactionRepository.findById(txId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
        tx.setFlagged(false);
        tx.setFlagReason(null);
        auditService.log(adminUsername, "ADMIN", "CLEAR_FRAUD_FLAG", "TRANSACTION",
                tx.getReferenceNo(), "Cleared anomaly flag");
        return mapper.toTransactionResponse(transactionRepository.save(tx));
    }

    @Transactional
    public int creditMonthlyInterest(String adminUsername) {
        List<Account> activeAccounts = accountRepository.findByStatus(AccountStatus.ACTIVE);
        int credited = 0;
        for (Account acc : activeAccounts) {
            if (acc.getBalance().compareTo(BigDecimal.ZERO) <= 0
                    || acc.getInterestRate().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            BigDecimal monthlyRate = acc.getInterestRate()
                    .divide(BigDecimal.valueOf(1200), 8, RoundingMode.HALF_UP);
            BigDecimal interest = acc.getBalance().multiply(monthlyRate).setScale(2, RoundingMode.HALF_UP);
            if (interest.compareTo(BigDecimal.ZERO) > 0) {
                acc.setBalance(acc.getBalance().add(interest));
                accountRepository.save(acc);
                recordTx(acc, null, TransactionType.INTEREST_CREDIT, interest, acc.getBalance(),
                        "Monthly Interest Credit @ " + acc.getInterestRate() + "% p.a.", "INTEREST");
                notificationService.notify(acc.getCustomer().getEmail(), "Interest Credited",
                        "Monthly interest of ₹" + interest + " credited to A/C " + acc.getAccountNo(), "SUCCESS");
                credited++;
            }
        }
        auditService.log(adminUsername, "ADMIN", "CREDIT_INTEREST", "SYSTEM", "ALL",
                "Credited monthly interest to " + credited + " active accounts");
        return credited;
    }

    public AdminDashboardResponse getAdminDashboard() {
        return new AdminDashboardResponse(
                customerRepository.count(),
                customerRepository.countByKycStatus(KycStatus.VERIFIED),
                customerRepository.countByKycStatus(KycStatus.PENDING),
                accountRepository.count(),
                accountRepository.countByStatus(AccountStatus.ACTIVE),
                accountRepository.countByStatus(AccountStatus.FROZEN),
                accountRepository.countByStatus(AccountStatus.CLOSED),
                accountRepository.getTotalBankBalance(),
                transactionRepository.sumByTransactionType(TransactionType.DEPOSIT),
                transactionRepository.sumByTransactionType(TransactionType.WITHDRAW),
                loanRepository.countByStatus(LoanStatus.PENDING),
                loanRepository.countByStatus(LoanStatus.ACTIVE),
                fdRepository.countByStatus(FdStatus.ACTIVE),
                transactionRepository.countByFlaggedTrue(),
                ticketRepository.countByStatus("OPEN")
        );
    }

    private BankTransaction recordTx(Account account, Long counterparty, TransactionType type,
                                     BigDecimal amount, BigDecimal balanceAfter, String description, String category) {
        boolean isHighRisk = (type == TransactionType.TRANSFER_OUT || type == TransactionType.WITHDRAW)
                && (amount.compareTo(FRAUD_FLAG_THRESHOLD) >= 0
                || amount.compareTo(account.getDailyTransferLimit().multiply(new BigDecimal("0.80"))) >= 0);

        BankTransaction tx = BankTransaction.builder()
                .referenceNo("TXN-" + UUID.randomUUID().toString().substring(0, 10).toUpperCase())
                .account(account)
                .counterpartyAccountNo(counterparty)
                .transactionType(type)
                .amount(amount)
                .balanceAfter(balanceAfter)
                .description(description)
                .category(category != null ? category : "GENERAL")
                .flagged(isHighRisk)
                .flagReason(isHighRisk ? "High-value debit (₹" + amount + ")" : null)
                .status("SUCCESS")
                .build();

        BankTransaction saved = transactionRepository.save(tx);
        if (isHighRisk) {
            notificationService.notify("admin@ajeetbank.com", "Fraud / High-Value Alert",
                    "Flagged " + type + " of ₹" + amount + " on A/C " + account.getAccountNo() + " (" + saved.getReferenceNo() + ")", "ALERT");
        }
        return saved;
    }

    private void enforceAccountOwnerOrAdmin(Account account, BankUser actor) {
        if (actor.getRole() == Role.ADMIN) return;
        if (actor.getCustomer() == null ||
                !account.getCustomer().getCustomerId().equals(actor.getCustomer().getCustomerId())) {
            throw new UnauthorizedActionException("Access denied for account " + account.getAccountNo());
        }
    }

    private void ensureActive(Account account) {
        if (account.getStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Account " + account.getAccountNo() + " is " + account.getStatus() + ". Only ACTIVE accounts can transact.");
        }
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
