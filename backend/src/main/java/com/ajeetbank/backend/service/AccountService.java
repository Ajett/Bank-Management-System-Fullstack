package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.BankingDtos.*;
import com.ajeetbank.backend.entity.*;
import com.ajeetbank.backend.enums.*;
import com.ajeetbank.backend.exception.*;
import com.ajeetbank.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountService {

    private static final long START_ACCOUNT_NO = 100000000001L;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AccountRepository accountRepository;
    private final CustomerRepository customerRepository;
    private final BankTransactionRepository transactionRepository;
    private final DebitCardRepository debitCardRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;
    private final AuditService auditService;

    @Transactional
    public AccountResponse openAccount(OpenAccountRequest req, String actorUsername, String actorRole) {
        Customer customer = customerRepository.findById(req.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + req.customerId()));

        Account account = createAccountInternal(
                customer, req.accountType(), req.branchName().trim(),
                req.initialBalance(), req.pin(), actorUsername, actorRole
        );
        return mapper.toAccountResponse(account);
    }

    @Transactional
    public Account createAccountInternal(Customer customer, AccountType accountType, String branchName,
                                         BigDecimal initialBalance, String rawPin,
                                         String actorUsername, String actorRole) {
        long nextAccountNo = accountRepository.findMaxAccountNo()
                .map(max -> max + 1)
                .orElse(START_ACCOUNT_NO);

        Account account = new Account();
        account.setAccountNo(nextAccountNo);
        account.setCustomer(customer);
        account.setAccountType(accountType);
        account.setBranchName(branchName);
        account.setIfscCode(generateIfsc(branchName));
        account.setUpiId(generateUpiId(customer.getName(), nextAccountNo));
        account.setBalance(initialBalance != null ? initialBalance : BigDecimal.ZERO);
        account.setPinHash(passwordEncoder.encode(rawPin));
        account.setStatus(AccountStatus.ACTIVE);
        account.setInterestRate(defaultInterestRate(accountType));
        account.setDailyTransferLimit(accountType == AccountType.CURRENT
                ? new BigDecimal("500000.00") : new BigDecimal("100000.00"));
        account.setFailedPinAttempts(0);

        Account saved = accountRepository.save(account);

        if (saved.getBalance().compareTo(BigDecimal.ZERO) > 0) {
            BankTransaction tx = BankTransaction.builder()
                    .referenceNo("TXN-" + UUID.randomUUID().toString().substring(0, 10).toUpperCase())
                    .account(saved)
                    .transactionType(TransactionType.DEPOSIT)
                    .amount(saved.getBalance())
                    .balanceAfter(saved.getBalance())
                    .description("Initial account opening deposit")
                    .category("CASH")
                    .status("SUCCESS")
                    .build();
            transactionRepository.save(tx);
        }

        DebitCard card = new DebitCard();
        card.setAccount(saved);
        card.setHolderName(customer.getName().toUpperCase());
        card.setCardNumber(generateCardNumber());
        card.setExpiryDate(String.format("%02d/%02d", LocalDate.now().getMonthValue(), (LocalDate.now().getYear() + 5) % 100));
        card.setCvv(String.format("%03d", RANDOM.nextInt(900) + 100));
        card.setCardNetwork(accountType == AccountType.CURRENT ? "VISA" : "RUPAY");
        card.setDailyLimit(new BigDecimal("50000.00"));
        card.setStatus(CardStatus.ACTIVE);
        debitCardRepository.save(card);

        auditService.log(actorUsername, actorRole, "OPEN_ACCOUNT", "ACCOUNT",
                String.valueOf(saved.getAccountNo()),
                "Opened " + accountType + " account with balance " + saved.getBalance());

        return saved;
    }

    public List<AccountResponse> getAllAccounts() {
        return accountRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::toAccountResponse)
                .toList();
    }

    public List<AccountResponse> getAccountsByCustomerId(Integer customerId) {
        return accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(mapper::toAccountResponse)
                .toList();
    }

    public AccountResponse getAccount(Long accountNo, BankUser requester) {
        Account account = accountRepository.findById(accountNo)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNo));
        enforceAccess(account, requester);
        return mapper.toAccountResponse(account);
    }

    public Map<String, Object> lookupUpi(String upiId) {
        Account acc = accountRepository.findByUpiId(upiId.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("No active account found for UPI ID: " + upiId));
        if (acc.getStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Recipient account is currently " + acc.getStatus());
        }
        String num = String.valueOf(acc.getAccountNo());
        String masked = "XXXX" + num.substring(Math.max(0, num.length() - 4));
        return Map.of(
                "upiId", acc.getUpiId(),
                "recipientName", acc.getCustomer().getName(),
                "maskedAccount", masked,
                "accountNo", acc.getAccountNo(),
                "bankName", "Ajeet Bank"
        );
    }

    @Transactional
    public AccountResponse updateAccountStatus(Long accountNo, AccountStatus newStatus, String actorUsername) {
        Account account = accountRepository.findByIdWithLock(accountNo)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNo));

        if (newStatus == AccountStatus.CLOSED && account.getBalance().compareTo(BigDecimal.ZERO) > 0) {
            throw new BadRequestException("Cannot close account with positive balance (₹" + account.getBalance() + "). Withdraw or transfer funds first.");
        }

        account.setStatus(newStatus);
        Account saved = accountRepository.save(account);
        auditService.log(actorUsername, "ADMIN", "UPDATE_ACCOUNT_STATUS", "ACCOUNT",
                String.valueOf(accountNo), "Account status changed to " + newStatus);
        return mapper.toAccountResponse(saved);
    }

    @Transactional
    public AccountResponse unlockAccountPin(Long accountNo, String adminUsername) {
        Account account = accountRepository.findByIdWithLock(accountNo)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNo));
        account.setFailedPinAttempts(0);
        account.setPinLockedUntil(null);
        Account saved = accountRepository.save(account);
        auditService.log(adminUsername, "ADMIN", "UNLOCK_PIN", "ACCOUNT",
                String.valueOf(accountNo), "Unlocked account PIN after failed attempts");
        return mapper.toAccountResponse(saved);
    }

    @Transactional
    public void changePin(ChangePinRequest req, BankUser requester) {
        Account account = accountRepository.findById(req.accountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + req.accountNo()));
        enforceAccess(account, requester);
        verifyPinWithStrikeLock(account, req.currentPin());
        account.setPinHash(passwordEncoder.encode(req.newPin()));
        accountRepository.save(account);
        auditService.log(requester.getUsername(), requester.getRole().name(), "CHANGE_PIN",
                "ACCOUNT", String.valueOf(req.accountNo()), "Account PIN changed");
    }

    public void verifyPinWithStrikeLock(Account account, String rawPin) {
        if (account.getPinLockedUntil() != null && account.getPinLockedUntil().isAfter(LocalDateTime.now())) {
            throw new InvalidPinException("Account PIN is temporarily locked due to 3 incorrect attempts. Try again later or contact Admin.");
        }
        if (rawPin == null || !passwordEncoder.matches(rawPin, account.getPinHash())) {
            int attempts = (account.getFailedPinAttempts() != null ? account.getFailedPinAttempts() : 0) + 1;
            account.setFailedPinAttempts(attempts);
            if (attempts >= 3) {
                account.setPinLockedUntil(LocalDateTime.now().plusMinutes(15));
                accountRepository.save(account);
                throw new InvalidPinException("Incorrect PIN. Account PIN locked for 15 minutes after 3 failed attempts.");
            }
            accountRepository.save(account);
            throw new InvalidPinException("Invalid 4-digit PIN. " + (3 - attempts) + " attempt(s) remaining before lock.");
        }
        if (account.getFailedPinAttempts() != null && account.getFailedPinAttempts() > 0) {
            account.setFailedPinAttempts(0);
            account.setPinLockedUntil(null);
            accountRepository.save(account);
        }
    }

    public void enforceAccess(Account account, BankUser requester) {
        if (requester.getRole() == Role.ADMIN) {
            return;
        }
        if (requester.getCustomer() == null ||
                !account.getCustomer().getCustomerId().equals(requester.getCustomer().getCustomerId())) {
            throw new UnauthorizedActionException("You do not have access to account " + account.getAccountNo());
        }
    }

    public static String generateUpiId(String customerName, long accountNo) {
        String clean = customerName.toLowerCase().replaceAll("[^a-z0-9]", "");
        if (clean.length() > 10) clean = clean.substring(0, 10);
        if (clean.isBlank()) clean = "user";
        String accStr = String.valueOf(accountNo);
        String suffix = accStr.substring(Math.max(0, accStr.length() - 4));
        return clean + "." + suffix + "@ajeetbank";
    }

    private BigDecimal defaultInterestRate(AccountType type) {
        return switch (type) {
            case SAVINGS -> new BigDecimal("4.00");
            case SALARY -> new BigDecimal("4.50");
            case CURRENT -> new BigDecimal("0.50");
        };
    }

    private String generateIfsc(String branchName) {
        int hash = Math.abs(branchName.toUpperCase().hashCode()) % 9000 + 1000;
        return "AJBK000" + hash;
    }

    private String generateCardNumber() {
        StringBuilder sb = new StringBuilder("4532");
        for (int i = 0; i < 12; i++) {
            sb.append(RANDOM.nextInt(10));
        }
        return sb.toString();
    }
}
