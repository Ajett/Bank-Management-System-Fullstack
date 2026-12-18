package com.ajeetbank.backend;

import com.ajeetbank.backend.entity.Account;
import com.ajeetbank.backend.entity.Customer;
import com.ajeetbank.backend.enums.AccountStatus;
import com.ajeetbank.backend.enums.AccountType;
import com.ajeetbank.backend.exception.BadRequestException;
import com.ajeetbank.backend.exception.InsufficientBalanceException;
import com.ajeetbank.backend.exception.InvalidPinException;
import com.ajeetbank.backend.repository.*;
import com.ajeetbank.backend.service.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BankManagementUnitTests {

    @Mock private AccountRepository accountRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private BankTransactionRepository transactionRepository;
    @Mock private DebitCardRepository debitCardRepository;
    @Mock private LoanRepository loanRepository;
    @Mock private FixedDepositRepository fdRepository;
    @Mock private ServiceTicketRepository ticketRepository;
    @Mock private NotificationService notificationService;
    @Mock private AuditService auditService;
    @Mock private OtpService otpService;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final DtoMapper dtoMapper = new DtoMapper();

    @Test
    void emiCalculation_matchesStandardAmortization() {
        BigDecimal emi = ProductService.calculateEmi(new BigDecimal("100000"), new BigDecimal("12.00"), 12);
        assertEquals(new BigDecimal("8884.88"), emi);
    }

    @Test
    void upiIdGeneration_formatsCleanly() {
        String upi = AccountService.generateUpiId("Rahul Sharma", 100000000001L);
        assertEquals("rahulsharm.0001@ajeetbank", upi);
    }

    @Test
    void pinStrikeLock_locksAfterThreeWrongAttempts() {
        AccountService service = new AccountService(
                accountRepository, customerRepository, transactionRepository,
                debitCardRepository, passwordEncoder, dtoMapper, auditService
        );
        Account acc = Account.builder()
                .accountNo(100000000001L)
                .pinHash(passwordEncoder.encode("1234"))
                .failedPinAttempts(0)
                .build();

        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(InvalidPinException.class, () -> service.verifyPinWithStrikeLock(acc, "9999"));
        assertEquals(1, acc.getFailedPinAttempts());
        assertNull(acc.getPinLockedUntil());

        assertThrows(InvalidPinException.class, () -> service.verifyPinWithStrikeLock(acc, "9999"));
        assertEquals(2, acc.getFailedPinAttempts());

        assertThrows(InvalidPinException.class, () -> service.verifyPinWithStrikeLock(acc, "9999"));
        assertEquals(3, acc.getFailedPinAttempts());
        assertNotNull(acc.getPinLockedUntil());
    }

    @Test
    void otpService_generatesAndRejectsReuse() {
        OtpService realOtp = new OtpService();
        String code = realOtp.generateOtp("rahul@ajeetbank.com", "TRANSFER");
        assertEquals(6, code.length());
        assertDoesNotThrow(() -> realOtp.verifyOtp("rahul@ajeetbank.com", "TRANSFER", code));
        assertThrows(BadRequestException.class, () -> realOtp.verifyOtp("rahul@ajeetbank.com", "TRANSFER", code));
    }

    @Test
    void transfer_throwsOnInsufficientBalance() {
        AccountService accountService = new AccountService(
                accountRepository, customerRepository, transactionRepository,
                debitCardRepository, passwordEncoder, dtoMapper, auditService
        );
        TransactionService txService = new TransactionService(
                accountRepository, transactionRepository, customerRepository,
                loanRepository, fdRepository, ticketRepository,
                accountService, otpService, notificationService, dtoMapper, auditService
        );

        Customer c1 = Customer.builder().customerId(1).name("Sender").email("s@ajeetbank.com").build();
        Customer c2 = Customer.builder().customerId(2).name("Receiver").email("r@ajeetbank.com").build();
        Account fromAcc = Account.builder()
                .accountNo(100000000001L).customer(c1).accountType(AccountType.SAVINGS)
                .balance(new BigDecimal("500.00")).status(AccountStatus.ACTIVE)
                .dailyTransferLimit(new BigDecimal("100000.00")).build();
        Account toAcc = Account.builder()
                .accountNo(100000000002L).customer(c2).accountType(AccountType.SAVINGS)
                .balance(new BigDecimal("1000.00")).status(AccountStatus.ACTIVE)
                .dailyTransferLimit(new BigDecimal("100000.00")).build();

        when(accountRepository.findByIdWithLock(100000000001L)).thenReturn(Optional.of(fromAcc));
        when(accountRepository.findByIdWithLock(100000000002L)).thenReturn(Optional.of(toAcc));
        when(transactionRepository.sumAmountSince(any(), any(), any())).thenReturn(BigDecimal.ZERO);

        assertThrows(InsufficientBalanceException.class, () ->
                txService.executeTransferInternal(
                        100000000001L, 100000000002L, new BigDecimal("1500.00"),
                        null, "Test", "TRANSFER", null, false
                )
        );
    }
}
