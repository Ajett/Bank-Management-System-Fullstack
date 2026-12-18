package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.ProductDtos.*;
import com.ajeetbank.backend.entity.*;
import com.ajeetbank.backend.enums.*;
import com.ajeetbank.backend.exception.*;
import com.ajeetbank.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final BeneficiaryRepository beneficiaryRepository;
    private final LoanRepository loanRepository;
    private final FixedDepositRepository fdRepository;
    private final RecurringDepositRepository rdRepository;
    private final ScheduledPaymentRepository scheduledPaymentRepository;
    private final ServiceTicketRepository ticketRepository;
    private final DebitCardRepository debitCardRepository;
    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;
    private final AccountService accountService;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final AuditService auditService;

    // --- BENEFICIARIES ---
    public List<BeneficiaryResponse> getBeneficiaries(Integer customerId) {
        return beneficiaryRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(customerId)
                .stream().map(mapper::toBeneficiaryResponse).toList();
    }

    @Transactional
    public BeneficiaryResponse addBeneficiary(BeneficiaryRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        if (beneficiaryRepository.existsByCustomerCustomerIdAndAccountNo(customer.getCustomerId(), req.accountNo())) {
            throw new DuplicateResourceException("Beneficiary with account " + req.accountNo() + " already saved.");
        }
        Beneficiary b = Beneficiary.builder()
                .customer(customer)
                .beneficiaryName(req.beneficiaryName().trim())
                .accountNo(req.accountNo())
                .ifscCode(req.ifscCode().trim().toUpperCase())
                .bankName(req.bankName().trim())
                .nickname(req.nickname() != null ? req.nickname().trim() : null)
                .build();
        return mapper.toBeneficiaryResponse(beneficiaryRepository.save(b));
    }

    @Transactional
    public void deleteBeneficiary(Long id, BankUser user) {
        Beneficiary b = beneficiaryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Beneficiary not found"));
        if (user.getRole() != Role.ADMIN && !b.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Cannot delete another customer's beneficiary.");
        }
        beneficiaryRepository.delete(b);
    }

    // --- LOANS ---
    @Transactional
    public LoanResponse applyLoan(LoanApplicationRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        Account linked = accountRepository.findById(req.linkedAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Linked account not found: " + req.linkedAccountNo()));
        if (!linked.getCustomer().getCustomerId().equals(customer.getCustomerId())) {
            throw new UnauthorizedActionException("You can only link your own account to a loan.");
        }

        BigDecimal rate = switch (req.loanType()) {
            case HOME -> new BigDecimal("8.50");
            case EDUCATION -> new BigDecimal("9.00");
            case VEHICLE -> new BigDecimal("9.75");
            case PERSONAL -> new BigDecimal("11.50");
        };

        BigDecimal emi = calculateEmi(req.principalAmount(), rate, req.tenureMonths());
        BigDecimal totalPayable = emi.multiply(BigDecimal.valueOf(req.tenureMonths())).setScale(2, RoundingMode.HALF_UP);

        Loan loan = Loan.builder()
                .loanNumber("LN-" + (100000 + RANDOM.nextInt(900000)))
                .customer(customer)
                .linkedAccountNo(linked.getAccountNo())
                .loanType(req.loanType())
                .principalAmount(req.principalAmount())
                .interestRate(rate)
                .tenureMonths(req.tenureMonths())
                .emiAmount(emi)
                .remainingBalance(totalPayable)
                .status(LoanStatus.PENDING)
                .purpose(req.purpose().trim())
                .build();

        Loan saved = loanRepository.save(loan);
        notificationService.notify("admin@ajeetbank.com", "New Loan Application",
                customer.getName() + " applied for " + req.loanType() + " loan of ₹" + req.principalAmount(), "INFO");
        auditService.log(user.getUsername(), user.getRole().name(), "APPLY_LOAN", "LOAN",
                saved.getLoanNumber(), "Applied for " + req.loanType() + " loan of ₹" + req.principalAmount());
        return mapper.toLoanResponse(saved);
    }

    public List<LoanResponse> getLoans(BankUser user) {
        List<Loan> list = user.getRole() == Role.ADMIN
                ? loanRepository.findAllByOrderByAppliedAtDesc()
                : loanRepository.findByCustomerCustomerIdOrderByAppliedAtDesc(requireCustomer(user).getCustomerId());
        return list.stream().map(mapper::toLoanResponse).toList();
    }

    @Transactional
    public LoanResponse approveOrRejectLoan(Long loanId, boolean approve, String adminUsername) {
        Loan loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found"));
        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new BadRequestException("Only PENDING loans can be processed.");
        }

        if (approve) {
            Account acc = accountRepository.findByIdWithLock(loan.getLinkedAccountNo())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked account not found"));
            if (acc.getStatus() != AccountStatus.ACTIVE) {
                throw new BadRequestException("Linked account must be ACTIVE for loan disbursement.");
            }
            acc.setBalance(acc.getBalance().add(loan.getPrincipalAmount()));
            accountRepository.save(acc);

            recordTx(acc, TransactionType.LOAN_DISBURSEMENT, loan.getPrincipalAmount(), acc.getBalance(),
                    "Loan Disbursed: " + loan.getLoanNumber(), "LOAN");

            loan.setStatus(LoanStatus.ACTIVE);
            loan.setApprovedAt(LocalDateTime.now());
            notificationService.notify(loan.getCustomer().getEmail(), "Loan Approved & Disbursed!",
                    loan.getLoanNumber() + " for ₹" + loan.getPrincipalAmount() + " credited to A/C " + acc.getAccountNo(), "SUCCESS");
            auditService.log(adminUsername, "ADMIN", "APPROVE_LOAN", "LOAN",
                    loan.getLoanNumber(), "Approved & disbursed ₹" + loan.getPrincipalAmount());
        } else {
            loan.setStatus(LoanStatus.REJECTED);
            notificationService.notify(loan.getCustomer().getEmail(), "Loan Application Rejected",
                    "Your loan application " + loan.getLoanNumber() + " was not approved.", "WARNING");
            auditService.log(adminUsername, "ADMIN", "REJECT_LOAN", "LOAN",
                    loan.getLoanNumber(), "Loan application rejected");
        }
        return mapper.toLoanResponse(loanRepository.save(loan));
    }

    @Transactional
    public LoanResponse payEmi(Long loanId, PayEmiRequest req, BankUser user) {
        Loan loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found"));
        if (user.getRole() != Role.ADMIN &&
                !loan.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied for loan " + loan.getLoanNumber());
        }
        if (loan.getStatus() != LoanStatus.ACTIVE) {
            throw new BadRequestException("Loan is not ACTIVE.");
        }

        Account acc = accountRepository.findByIdWithLock(loan.getLinkedAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Linked account not found"));
        accountService.verifyPinWithStrikeLock(acc, req.pin());

        BigDecimal payment = loan.getEmiAmount().min(loan.getRemainingBalance());
        if (acc.getBalance().compareTo(payment) < 0) {
            throw new InsufficientBalanceException("Insufficient balance to pay EMI of ₹" + payment);
        }

        acc.setBalance(acc.getBalance().subtract(payment));
        accountRepository.save(acc);
        recordTx(acc, TransactionType.EMI_PAYMENT, payment, acc.getBalance(),
                "EMI #" + (loan.getPaidEmis() + 1) + " for " + loan.getLoanNumber(), "EMI");

        loan.setPaidEmis(loan.getPaidEmis() + 1);
        loan.setRemainingBalance(loan.getRemainingBalance().subtract(payment).max(BigDecimal.ZERO));
        if (loan.getRemainingBalance().compareTo(BigDecimal.ZERO) == 0 || loan.getPaidEmis() >= loan.getTenureMonths()) {
            loan.setRemainingBalance(BigDecimal.ZERO);
            loan.setStatus(LoanStatus.CLOSED);
        }

        auditService.log(user.getUsername(), user.getRole().name(), "PAY_EMI", "LOAN",
                loan.getLoanNumber(), "Paid EMI ₹" + payment);
        return mapper.toLoanResponse(loanRepository.save(loan));
    }

    public static BigDecimal calculateEmi(BigDecimal principal, BigDecimal annualRatePercent, int months) {
        BigDecimal monthlyRate = annualRatePercent.divide(BigDecimal.valueOf(1200), 10, RoundingMode.HALF_UP);
        if (monthlyRate.compareTo(BigDecimal.ZERO) == 0) {
            return principal.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);
        }
        BigDecimal onePlusR = BigDecimal.ONE.add(monthlyRate);
        BigDecimal pow = onePlusR.pow(months, MathContext.DECIMAL128);
        BigDecimal numerator = principal.multiply(monthlyRate).multiply(pow);
        BigDecimal denominator = pow.subtract(BigDecimal.ONE);
        return numerator.divide(denominator, 2, RoundingMode.HALF_UP);
    }

    // --- FIXED DEPOSITS ---
    @Transactional
    public FixedDepositResponse bookFd(FixedDepositRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        Account acc = accountRepository.findByIdWithLock(req.sourceAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + req.sourceAccountNo()));
        if (!acc.getCustomer().getCustomerId().equals(customer.getCustomerId())) {
            throw new UnauthorizedActionException("You can only book FD from your own account.");
        }
        if (acc.getStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Source account must be ACTIVE.");
        }
        accountService.verifyPinWithStrikeLock(acc, req.pin());

        if (acc.getBalance().compareTo(req.principalAmount()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance in account.");
        }

        BigDecimal rate = req.tenureMonths() >= 24 ? new BigDecimal("7.25")
                : req.tenureMonths() >= 12 ? new BigDecimal("6.75") : new BigDecimal("6.00");

        double years = req.tenureMonths() / 12.0;
        double factor = Math.pow(1.0 + (rate.doubleValue() / 400.0), 4.0 * years);
        BigDecimal maturity = req.principalAmount().multiply(BigDecimal.valueOf(factor)).setScale(2, RoundingMode.HALF_UP);

        acc.setBalance(acc.getBalance().subtract(req.principalAmount()));
        accountRepository.save(acc);

        FixedDeposit fd = FixedDeposit.builder()
                .fdNumber("FD-" + (100000 + RANDOM.nextInt(900000)))
                .customer(customer)
                .sourceAccountNo(acc.getAccountNo())
                .principalAmount(req.principalAmount())
                .interestRate(rate)
                .tenureMonths(req.tenureMonths())
                .maturityAmount(maturity)
                .startDate(LocalDate.now())
                .maturityDate(LocalDate.now().plusMonths(req.tenureMonths()))
                .status(FdStatus.ACTIVE)
                .build();

        FixedDeposit saved = fdRepository.save(fd);
        recordTx(acc, TransactionType.FD_BOOKING, req.principalAmount(), acc.getBalance(),
                "Fixed Deposit Booked: " + saved.getFdNumber(), "INVESTMENT");
        notificationService.notify(customer.getEmail(), "Fixed Deposit Booked",
                saved.getFdNumber() + " for ₹" + req.principalAmount() + " @ " + rate + "% p.a.", "SUCCESS");
        auditService.log(user.getUsername(), user.getRole().name(), "BOOK_FD", "FD",
                saved.getFdNumber(), "Booked FD of ₹" + req.principalAmount() + " for " + req.tenureMonths() + " months");
        return mapper.toFdResponse(saved);
    }

    public List<FixedDepositResponse> getFixedDeposits(BankUser user) {
        List<FixedDeposit> list = user.getRole() == Role.ADMIN
                ? fdRepository.findAllByOrderByStartDateDesc()
                : fdRepository.findByCustomerCustomerIdOrderByStartDateDesc(requireCustomer(user).getCustomerId());
        return list.stream().map(mapper::toFdResponse).toList();
    }

    @Transactional
    public FixedDepositResponse closeFd(Long fdId, BankUser user) {
        FixedDeposit fd = fdRepository.findById(fdId)
                .orElseThrow(() -> new ResourceNotFoundException("Fixed Deposit not found"));
        if (user.getRole() != Role.ADMIN &&
                !fd.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        if (fd.getStatus() != FdStatus.ACTIVE) {
            throw new BadRequestException("Fixed Deposit is already closed.");
        }

        boolean matured = !LocalDate.now().isBefore(fd.getMaturityDate());
        BigDecimal payout = matured ? fd.getMaturityAmount()
                : fd.getPrincipalAmount().multiply(new BigDecimal("1.02")).setScale(2, RoundingMode.HALF_UP);

        Account acc = accountRepository.findByIdWithLock(fd.getSourceAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));
        acc.setBalance(acc.getBalance().add(payout));
        accountRepository.save(acc);

        fd.setStatus(matured ? FdStatus.MATURED : FdStatus.PREMATURE_CLOSED);
        FixedDeposit saved = fdRepository.save(fd);
        recordTx(acc, TransactionType.FD_MATURITY, payout, acc.getBalance(),
                (matured ? "FD Matured: " : "FD Premature Closure: ") + fd.getFdNumber(), "INVESTMENT");
        auditService.log(user.getUsername(), user.getRole().name(), "CLOSE_FD", "FD",
                fd.getFdNumber(), "Credited ₹" + payout + " back to account " + acc.getAccountNo());
        return mapper.toFdResponse(saved);
    }

    // --- RECURRING DEPOSITS (RD) ---
    @Transactional
    public RecurringDepositResponse bookRd(RecurringDepositRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        Account acc = accountRepository.findByIdWithLock(req.sourceAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + req.sourceAccountNo()));
        if (!acc.getCustomer().getCustomerId().equals(customer.getCustomerId())) {
            throw new UnauthorizedActionException("You can only book RD from your own account.");
        }
        if (acc.getStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Source account must be ACTIVE.");
        }
        accountService.verifyPinWithStrikeLock(acc, req.pin());
        if (acc.getBalance().compareTo(req.monthlyInstallment()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance for 1st RD installment.");
        }

        BigDecimal rate = req.tenureMonths() >= 24 ? new BigDecimal("7.10") : new BigDecimal("6.50");
        BigDecimal totalPrincipal = req.monthlyInstallment().multiply(BigDecimal.valueOf(req.tenureMonths()));
        // Standard RD interest approximation: P * n*(n+1)/(2*12) * r/100
        double n = req.tenureMonths();
        double interest = req.monthlyInstallment().doubleValue() * (n * (n + 1) / 24.0) * (rate.doubleValue() / 100.0);
        BigDecimal maturity = totalPrincipal.add(BigDecimal.valueOf(interest)).setScale(2, RoundingMode.HALF_UP);

        acc.setBalance(acc.getBalance().subtract(req.monthlyInstallment()));
        accountRepository.save(acc);

        RecurringDeposit rd = RecurringDeposit.builder()
                .rdNumber("RD-" + (100000 + RANDOM.nextInt(900000)))
                .customer(customer)
                .sourceAccountNo(acc.getAccountNo())
                .monthlyInstallment(req.monthlyInstallment())
                .interestRate(rate)
                .tenureMonths(req.tenureMonths())
                .paidInstallments(1)
                .totalDeposited(req.monthlyInstallment())
                .maturityAmount(maturity)
                .nextDebitDate(LocalDate.now().plusMonths(1))
                .maturityDate(LocalDate.now().plusMonths(req.tenureMonths()))
                .status(FdStatus.ACTIVE)
                .build();

        RecurringDeposit saved = rdRepository.save(rd);
        recordTx(acc, TransactionType.RD_INSTALLMENT, req.monthlyInstallment(), acc.getBalance(),
                "RD Installment #1: " + saved.getRdNumber(), "INVESTMENT");
        notificationService.notify(customer.getEmail(), "Recurring Deposit Started",
                saved.getRdNumber() + " monthly SIP ₹" + req.monthlyInstallment() + " started.", "SUCCESS");
        return mapper.toRdResponse(saved);
    }

    public List<RecurringDepositResponse> getRds(BankUser user) {
        List<RecurringDeposit> list = user.getRole() == Role.ADMIN
                ? rdRepository.findAll()
                : rdRepository.findByCustomerCustomerIdOrderByIdDesc(requireCustomer(user).getCustomerId());
        return list.stream().map(mapper::toRdResponse).toList();
    }

    @Transactional
    public RecurringDepositResponse payRdInstallment(Long rdId, BankUser user) {
        RecurringDeposit rd = rdRepository.findById(rdId)
                .orElseThrow(() -> new ResourceNotFoundException("RD not found"));
        if (user != null && user.getRole() != Role.ADMIN &&
                !rd.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        if (rd.getStatus() != FdStatus.ACTIVE) {
            throw new BadRequestException("RD is not ACTIVE.");
        }
        Account acc = accountRepository.findByIdWithLock(rd.getSourceAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));
        if (acc.getBalance().compareTo(rd.getMonthlyInstallment()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance for RD installment.");
        }
        acc.setBalance(acc.getBalance().subtract(rd.getMonthlyInstallment()));
        accountRepository.save(acc);

        rd.setPaidInstallments(rd.getPaidInstallments() + 1);
        rd.setTotalDeposited(rd.getTotalDeposited().add(rd.getMonthlyInstallment()));
        rd.setNextDebitDate(rd.getNextDebitDate().plusMonths(1));

        recordTx(acc, TransactionType.RD_INSTALLMENT, rd.getMonthlyInstallment(), acc.getBalance(),
                "RD Installment #" + rd.getPaidInstallments() + ": " + rd.getRdNumber(), "INVESTMENT");

        if (rd.getPaidInstallments() >= rd.getTenureMonths()) {
            acc.setBalance(acc.getBalance().add(rd.getMaturityAmount()));
            accountRepository.save(acc);
            rd.setStatus(FdStatus.MATURED);
            recordTx(acc, TransactionType.RD_MATURITY, rd.getMaturityAmount(), acc.getBalance(),
                    "RD Matured Payout: " + rd.getRdNumber(), "INVESTMENT");
        }
        return mapper.toRdResponse(rdRepository.save(rd));
    }

    @Transactional
    public RecurringDepositResponse closeRd(Long rdId, BankUser user) {
        RecurringDeposit rd = rdRepository.findById(rdId)
                .orElseThrow(() -> new ResourceNotFoundException("RD not found"));
        if (user.getRole() != Role.ADMIN &&
                !rd.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        if (rd.getStatus() != FdStatus.ACTIVE) {
            throw new BadRequestException("RD already closed.");
        }
        Account acc = accountRepository.findByIdWithLock(rd.getSourceAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));
        BigDecimal payout = rd.getTotalDeposited().multiply(new BigDecimal("1.02")).setScale(2, RoundingMode.HALF_UP);
        acc.setBalance(acc.getBalance().add(payout));
        accountRepository.save(acc);
        rd.setStatus(FdStatus.PREMATURE_CLOSED);
        recordTx(acc, TransactionType.RD_MATURITY, payout, acc.getBalance(),
                "RD Closed: " + rd.getRdNumber(), "INVESTMENT");
        return mapper.toRdResponse(rdRepository.save(rd));
    }

    // --- SCHEDULED PAYMENTS (STANDING INSTRUCTIONS) ---
    @Transactional
    public ScheduledPaymentResponse createScheduledPayment(ScheduledPaymentRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        Account fromAcc = accountRepository.findById(req.fromAccountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));
        if (!fromAcc.getCustomer().getCustomerId().equals(customer.getCustomerId())) {
            throw new UnauthorizedActionException("Access denied for source account.");
        }
        if (!accountRepository.existsById(req.toAccountNo())) {
            throw new ResourceNotFoundException("Recipient account not found: " + req.toAccountNo());
        }
        ScheduledPayment sp = ScheduledPayment.builder()
                .customer(customer)
                .fromAccountNo(req.fromAccountNo())
                .toAccountNo(req.toAccountNo())
                .beneficiaryName(req.beneficiaryName().trim())
                .amount(req.amount())
                .frequency(req.frequency().toUpperCase())
                .nextExecutionDate(req.nextExecutionDate())
                .description(req.description())
                .active(true)
                .build();
        return mapper.toScheduledPaymentResponse(scheduledPaymentRepository.save(sp));
    }

    public List<ScheduledPaymentResponse> getScheduledPayments(BankUser user) {
        List<ScheduledPayment> list = user.getRole() == Role.ADMIN
                ? scheduledPaymentRepository.findAll()
                : scheduledPaymentRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(requireCustomer(user).getCustomerId());
        return list.stream().map(mapper::toScheduledPaymentResponse).toList();
    }

    @Transactional
    public ScheduledPaymentResponse toggleScheduledPayment(Long id, BankUser user) {
        ScheduledPayment sp = scheduledPaymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Scheduled payment not found"));
        if (user.getRole() != Role.ADMIN &&
                !sp.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        sp.setActive(!sp.isActive());
        return mapper.toScheduledPaymentResponse(scheduledPaymentRepository.save(sp));
    }

    // --- SERVICE TICKETS ---
    @Transactional
    public ServiceTicketResponse createTicket(ServiceTicketRequest req, BankUser user) {
        Customer customer = requireCustomer(user);
        ServiceTicket ticket = ServiceTicket.builder()
                .ticketNumber("TKT-" + (100000 + RANDOM.nextInt(900000)))
                .customer(customer)
                .ticketType(req.ticketType().toUpperCase())
                .subject(req.subject().trim())
                .description(req.description().trim())
                .status("OPEN")
                .build();
        ServiceTicket saved = ticketRepository.save(ticket);
        notificationService.notify("admin@ajeetbank.com", "New Service Request",
                saved.getTicketNumber() + " (" + saved.getTicketType() + ") from " + customer.getName(), "INFO");
        return mapper.toTicketResponse(saved);
    }

    public List<ServiceTicketResponse> getTickets(BankUser user) {
        List<ServiceTicket> list = user.getRole() == Role.ADMIN
                ? ticketRepository.findAllByOrderByCreatedAtDesc()
                : ticketRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(requireCustomer(user).getCustomerId());
        return list.stream().map(mapper::toTicketResponse).toList();
    }

    @Transactional
    public ServiceTicketResponse resolveTicket(Long ticketId, ServiceTicketResolveRequest req, String adminUsername) {
        ServiceTicket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));
        t.setStatus(req.status().toUpperCase());
        t.setAdminRemarks(req.adminRemarks());
        t.setResolvedAt(LocalDateTime.now());
        ServiceTicket saved = ticketRepository.save(t);
        notificationService.notify(t.getCustomer().getEmail(), "Service Request Updated",
                t.getTicketNumber() + " marked " + saved.getStatus() + (req.adminRemarks() != null ? ": " + req.adminRemarks() : ""), "SUCCESS");
        auditService.log(adminUsername, "ADMIN", "RESOLVE_TICKET", "TICKET",
                t.getTicketNumber(), "Updated ticket status to " + saved.getStatus());
        return mapper.toTicketResponse(saved);
    }

    // --- VIRTUAL DEBIT CARDS ---
    public List<DebitCardResponse> getCards(BankUser user) {
        List<DebitCard> cards = user.getRole() == Role.ADMIN
                ? debitCardRepository.findAll()
                : debitCardRepository.findByAccountCustomerCustomerIdOrderByIssuedAtDesc(requireCustomer(user).getCustomerId());
        return cards.stream().map(mapper::toCardResponse).toList();
    }

    @Transactional
    public DebitCardResponse issueCard(DebitCardRequest req, BankUser user) {
        Account acc = accountRepository.findById(req.accountNo())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        if (user.getRole() != Role.ADMIN &&
                !acc.getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        DebitCard card = new DebitCard();
        card.setAccount(acc);
        card.setHolderName(acc.getCustomer().getName().toUpperCase());
        String prefix = "RUPAY".equalsIgnoreCase(req.cardNetwork()) ? "6521" : "4532";
        StringBuilder sb = new StringBuilder(prefix);
        for (int i = 0; i < 12; i++) sb.append(RANDOM.nextInt(10));
        card.setCardNumber(sb.toString());
        card.setExpiryDate(String.format("%02d/%02d", LocalDate.now().getMonthValue(), (LocalDate.now().getYear() + 5) % 100));
        card.setCvv(String.format("%03d", RANDOM.nextInt(900) + 100));
        card.setCardNetwork(req.cardNetwork() != null && !req.cardNetwork().isBlank() ? req.cardNetwork().toUpperCase() : "VISA");
        card.setStatus(CardStatus.ACTIVE);
        return mapper.toCardResponse(debitCardRepository.save(card));
    }

    @Transactional
    public DebitCardResponse toggleCardStatus(Long cardId, BankUser user) {
        DebitCard card = debitCardRepository.findById(cardId)
                .orElseThrow(() -> new ResourceNotFoundException("Card not found"));
        if (user.getRole() != Role.ADMIN &&
                !card.getAccount().getCustomer().getCustomerId().equals(requireCustomer(user).getCustomerId())) {
            throw new UnauthorizedActionException("Access denied.");
        }
        card.setStatus(card.getStatus() == CardStatus.ACTIVE ? CardStatus.BLOCKED : CardStatus.ACTIVE);
        DebitCard saved = debitCardRepository.save(card);
        auditService.log(user.getUsername(), user.getRole().name(), "TOGGLE_CARD", "CARD",
                String.valueOf(cardId), "Card status changed to " + saved.getStatus());
        return mapper.toCardResponse(saved);
    }

    private void recordTx(Account account, TransactionType type, BigDecimal amount, BigDecimal balanceAfter, String desc, String category) {
        BankTransaction tx = BankTransaction.builder()
                .referenceNo("TXN-" + UUID.randomUUID().toString().substring(0, 10).toUpperCase())
                .account(account)
                .transactionType(type)
                .amount(amount)
                .balanceAfter(balanceAfter)
                .description(desc)
                .category(category)
                .status("SUCCESS")
                .build();
        transactionRepository.save(tx);
    }

    private Customer requireCustomer(BankUser user) {
        if (user.getCustomer() == null) {
            throw new BadRequestException("Action requires a customer profile.");
        }
        return user.getCustomer();
    }
}
