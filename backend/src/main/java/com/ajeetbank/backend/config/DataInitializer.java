package com.ajeetbank.backend.config;

import com.ajeetbank.backend.entity.*;
import com.ajeetbank.backend.enums.*;
import com.ajeetbank.backend.repository.*;
import com.ajeetbank.backend.service.AccountService;
import com.ajeetbank.backend.service.NotificationService;
import com.ajeetbank.backend.service.ProductService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final BankUserRepository bankUserRepository;
    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;
    private final BeneficiaryRepository beneficiaryRepository;
    private final LoanRepository loanRepository;
    private final FixedDepositRepository fdRepository;
    private final RecurringDepositRepository rdRepository;
    private final ServiceTicketRepository ticketRepository;
    private final AccountService accountService;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        // Backfill UPI IDs for any pre-existing accounts in ajeet_bank
        List<Account> existingAccounts = accountRepository.findAll();
        for (Account acc : existingAccounts) {
            if (acc.getUpiId() == null || acc.getUpiId().isBlank()) {
                acc.setUpiId(AccountService.generateUpiId(acc.getCustomer().getName(), acc.getAccountNo()));
                accountRepository.save(acc);
            }
            if (acc.getFailedPinAttempts() == null) {
                acc.setFailedPinAttempts(0);
                accountRepository.save(acc);
            }
        }

        if (bankUserRepository.count() > 0) {
            return;
        }

        BankUser admin = BankUser.builder()
                .username("admin@ajeetbank.com")
                .passwordHash(passwordEncoder.encode("Admin@123"))
                .fullName("Ajeet Kumar (Bank Manager)")
                .role(Role.ADMIN)
                .enabled(true)
                .build();
        bankUserRepository.save(admin);

        Customer c1 = Customer.builder()
                .name("Rahul Sharma")
                .fatherName("Rajesh Sharma")
                .dob(LocalDate.of(1998, 5, 14))
                .email("rahul@ajeetbank.com")
                .phone("9876543210")
                .address("Sector 62, Noida, Uttar Pradesh")
                .aadhaarNo("451278963210")
                .panNo("ABCDE1234F")
                .nomineeName("Sunita Sharma")
                .nomineeRelation("Mother")
                .kycStatus(KycStatus.VERIFIED)
                .build();
        c1 = customerRepository.save(c1);

        bankUserRepository.save(BankUser.builder()
                .username("rahul@ajeetbank.com")
                .passwordHash(passwordEncoder.encode("Rahul@123"))
                .fullName(c1.getName())
                .role(Role.CUSTOMER)
                .customer(c1)
                .build());

        Account acc1 = accountService.createAccountInternal(
                c1, AccountType.SAVINGS, "Noida Sector 62 Branch",
                new BigDecimal("125000.00"), "1234", "SYSTEM", "ADMIN"
        );
        accountService.createAccountInternal(
                c1, AccountType.SALARY, "Connaught Place Branch",
                new BigDecimal("48500.00"), "1234", "SYSTEM", "ADMIN"
        );

        Customer c2 = Customer.builder()
                .name("Priya Verma")
                .fatherName("Anil Verma")
                .dob(LocalDate.of(1996, 11, 22))
                .email("priya@ajeetbank.com")
                .phone("9811223344")
                .address("Indiranagar, Bengaluru, Karnataka")
                .aadhaarNo("784512369852")
                .panNo("PQRSX5678K")
                .nomineeName("Anil Verma")
                .nomineeRelation("Father")
                .kycStatus(KycStatus.VERIFIED)
                .build();
        c2 = customerRepository.save(c2);

        bankUserRepository.save(BankUser.builder()
                .username("priya@ajeetbank.com")
                .passwordHash(passwordEncoder.encode("Priya@123"))
                .fullName(c2.getName())
                .role(Role.CUSTOMER)
                .customer(c2)
                .build());

        Account acc3 = accountService.createAccountInternal(
                c2, AccountType.CURRENT, "Bengaluru Indiranagar Branch",
                new BigDecimal("340000.00"), "4321", "SYSTEM", "ADMIN"
        );

        beneficiaryRepository.save(Beneficiary.builder()
                .customer(c1)
                .beneficiaryName("Priya Verma")
                .accountNo(acc3.getAccountNo())
                .ifscCode(acc3.getIfscCode())
                .bankName("Ajeet Bank")
                .nickname("Priya Business")
                .build());

        BigDecimal emi = ProductService.calculateEmi(new BigDecimal("200000.00"), new BigDecimal("9.00"), 24);
        loanRepository.save(Loan.builder()
                .loanNumber("LN-100101")
                .customer(c1)
                .linkedAccountNo(acc1.getAccountNo())
                .loanType(LoanType.EDUCATION)
                .principalAmount(new BigDecimal("200000.00"))
                .interestRate(new BigDecimal("9.00"))
                .tenureMonths(24)
                .emiAmount(emi)
                .remainingBalance(emi.multiply(BigDecimal.valueOf(22)))
                .paidEmis(2)
                .status(LoanStatus.ACTIVE)
                .purpose("Post-graduate certification program")
                .approvedAt(LocalDateTime.now().minusMonths(2))
                .build());

        BigDecimal emi2 = ProductService.calculateEmi(new BigDecimal("500000.00"), new BigDecimal("9.75"), 36);
        loanRepository.save(Loan.builder()
                .loanNumber("LN-100102")
                .customer(c2)
                .linkedAccountNo(acc3.getAccountNo())
                .loanType(LoanType.VEHICLE)
                .principalAmount(new BigDecimal("500000.00"))
                .interestRate(new BigDecimal("9.75"))
                .tenureMonths(36)
                .emiAmount(emi2)
                .remainingBalance(emi2.multiply(BigDecimal.valueOf(36)))
                .status(LoanStatus.PENDING)
                .purpose("Electric SUV Purchase")
                .build());

        fdRepository.save(FixedDeposit.builder()
                .fdNumber("FD-100501")
                .customer(c1)
                .sourceAccountNo(acc1.getAccountNo())
                .principalAmount(new BigDecimal("50000.00"))
                .interestRate(new BigDecimal("6.75"))
                .tenureMonths(12)
                .maturityAmount(new BigDecimal("53461.18"))
                .startDate(LocalDate.now().minusMonths(2))
                .maturityDate(LocalDate.now().plusMonths(10))
                .status(FdStatus.ACTIVE)
                .build());

        rdRepository.save(RecurringDeposit.builder()
                .rdNumber("RD-100301")
                .customer(c1)
                .sourceAccountNo(acc1.getAccountNo())
                .monthlyInstallment(new BigDecimal("5000.00"))
                .interestRate(new BigDecimal("6.50"))
                .tenureMonths(12)
                .paidInstallments(2)
                .totalDeposited(new BigDecimal("10000.00"))
                .maturityAmount(new BigDecimal("62112.50"))
                .nextDebitDate(LocalDate.now().plusMonths(1))
                .maturityDate(LocalDate.now().plusMonths(10))
                .status(FdStatus.ACTIVE)
                .build());

        ticketRepository.save(ServiceTicket.builder()
                .ticketNumber("TKT-401201")
                .customer(c1)
                .ticketType("CHEQUE_BOOK")
                .subject("Request 25-leaf Cheque Book")
                .description("Please dispatch a 25-leaf cheque book for Noida Sector 62 Savings Account.")
                .status("OPEN")
                .build());

        notificationService.notify("rahul@ajeetbank.com", "Welcome to Ajeet Bank",
                "Your Savings UPI ID " + acc1.getUpiId() + " is active!", "SUCCESS");
        notificationService.notify("admin@ajeetbank.com", "Pending Approvals",
                "1 loan application and 1 cheque book request awaiting review.", "INFO");
    }
}
