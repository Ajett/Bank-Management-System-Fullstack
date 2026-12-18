package com.ajeetbank.backend.controller;

import com.ajeetbank.backend.dto.BankingDtos.*;
import com.ajeetbank.backend.dto.ProductDtos.*;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.enums.Role;
import com.ajeetbank.backend.exception.BadRequestException;
import com.ajeetbank.backend.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/banking")
@RequiredArgsConstructor
public class BankingController {

    private final AuthService authService;
    private final AccountService accountService;
    private final TransactionService transactionService;
    private final ProductService productService;
    private final CustomerService customerService;
    private final StatementPdfService statementPdfService;
    private final OtpService otpService;
    private final NotificationService notificationService;

    @GetMapping("/profile")
    public ResponseEntity<CustomerResponse> getMyProfile(Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        if (user.getCustomer() == null) {
            throw new BadRequestException("Admin accounts do not have a customer profile.");
        }
        return ResponseEntity.ok(customerService.getCustomerById(user.getCustomer().getCustomerId()));
    }

    @PostMapping("/kyc/submit")
    public ResponseEntity<CustomerResponse> submitMyKyc(@Valid @RequestBody KycSubmitRequest req,
                                                        Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        if (user.getCustomer() == null) {
            throw new BadRequestException("Admin accounts do not have a customer profile.");
        }
        return ResponseEntity.ok(customerService.submitCustomerKyc(
                user.getCustomer().getCustomerId(), req, user.getUsername()
        ));
    }

    @GetMapping("/accounts")
    public ResponseEntity<List<AccountResponse>> getAccounts(Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        if (user.getRole() == Role.ADMIN) {
            return ResponseEntity.ok(accountService.getAllAccounts());
        }
        return ResponseEntity.ok(accountService.getAccountsByCustomerId(user.getCustomer().getCustomerId()));
    }

    @PostMapping("/accounts/open")
    public ResponseEntity<AccountResponse> openAdditionalAccount(@Valid @RequestBody OpenAccountRequest req,
                                                                 Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        if (user.getRole() != Role.ADMIN) {
            if (user.getCustomer() == null) throw new BadRequestException("Customer profile missing.");
            req = new OpenAccountRequest(
                    user.getCustomer().getCustomerId(),
                    req.accountType(),
                    req.branchName(),
                    req.initialBalance(),
                    req.pin()
            );
        }
        return ResponseEntity.ok(accountService.openAccount(req, user.getUsername(), user.getRole().name()));
    }

    @PostMapping("/accounts/change-pin")
    public ResponseEntity<Map<String, String>> changePin(@Valid @RequestBody ChangePinRequest req,
                                                         Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        accountService.changePin(req, user);
        return ResponseEntity.ok(Map.of("message", "4-digit PIN updated successfully."));
    }

    // --- OTP & UPI ---
    @PostMapping("/otp/request")
    public ResponseEntity<Map<String, String>> requestOtp(@RequestParam(defaultValue = "TRANSFER") String purpose,
                                                          Authentication auth) {
        String otp = otpService.generateOtp(auth.getName(), purpose);
        return ResponseEntity.ok(Map.of(
                "otp", otp,
                "message", "6-digit verification OTP generated (valid for 5 minutes)."
        ));
    }

    @GetMapping("/upi/lookup")
    public ResponseEntity<Map<String, Object>> lookupUpi(@RequestParam String upiId) {
        return ResponseEntity.ok(accountService.lookupUpi(upiId));
    }

    @PostMapping("/transactions/upi-pay")
    public ResponseEntity<TransactionResponse> upiPay(@Valid @RequestBody UpiPayRequest req, Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(transactionService.payByUpi(req, user));
    }

    // --- TRANSACTIONS & STATEMENTS ---
    @PostMapping("/transactions/deposit")
    public ResponseEntity<TransactionResponse> deposit(@Valid @RequestBody DepositWithdrawRequest req,
                                                       Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(transactionService.deposit(req, user));
    }

    @PostMapping("/transactions/withdraw")
    public ResponseEntity<TransactionResponse> withdraw(@Valid @RequestBody DepositWithdrawRequest req,
                                                        Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(transactionService.withdraw(req, user));
    }

    @PostMapping("/transactions/transfer")
    public ResponseEntity<TransactionResponse> transfer(@Valid @RequestBody TransferRequest req,
                                                        Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(transactionService.transfer(req, user));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<TransactionResponse>> getTransactions(
            @RequestParam(required = false) Long accountNo,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(transactionService.getFilteredTransactions(accountNo, category, fromDate, toDate, user));
    }

    @GetMapping("/accounts/{accountNo}/statement/pdf")
    public ResponseEntity<byte[]> downloadStatementPdf(@PathVariable Long accountNo, Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        byte[] pdf = statementPdfService.generateAccountStatementPdf(accountNo, user);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=statement-" + accountNo + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/accounts/{accountNo}/statement/csv")
    public ResponseEntity<byte[]> downloadStatementCsv(@PathVariable Long accountNo, Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        byte[] csv = transactionService.generateCsvStatement(accountNo, user);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=statement-" + accountNo + ".csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    // --- BENEFICIARIES ---
    @GetMapping("/beneficiaries")
    public ResponseEntity<List<BeneficiaryResponse>> getBeneficiaries(Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        if (user.getCustomer() == null) return ResponseEntity.ok(List.of());
        return ResponseEntity.ok(productService.getBeneficiaries(user.getCustomer().getCustomerId()));
    }

    @PostMapping("/beneficiaries")
    public ResponseEntity<BeneficiaryResponse> addBeneficiary(@Valid @RequestBody BeneficiaryRequest req,
                                                              Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(productService.addBeneficiary(req, user));
    }

    @DeleteMapping("/beneficiaries/{id}")
    public ResponseEntity<Map<String, String>> deleteBeneficiary(@PathVariable Long id, Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        productService.deleteBeneficiary(id, user);
        return ResponseEntity.ok(Map.of("message", "Beneficiary removed."));
    }

    // --- SCHEDULED PAYMENTS ---
    @GetMapping("/scheduled-payments")
    public ResponseEntity<List<ScheduledPaymentResponse>> getScheduledPayments(Authentication auth) {
        return ResponseEntity.ok(productService.getScheduledPayments(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/scheduled-payments")
    public ResponseEntity<ScheduledPaymentResponse> createScheduledPayment(@Valid @RequestBody ScheduledPaymentRequest req,
                                                                           Authentication auth) {
        return ResponseEntity.ok(productService.createScheduledPayment(req, authService.getUserByUsername(auth.getName())));
    }

    @PatchMapping("/scheduled-payments/{id}/toggle")
    public ResponseEntity<ScheduledPaymentResponse> toggleScheduledPayment(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(productService.toggleScheduledPayment(id, authService.getUserByUsername(auth.getName())));
    }

    // --- LOANS ---
    @GetMapping("/loans")
    public ResponseEntity<List<LoanResponse>> getLoans(Authentication auth) {
        return ResponseEntity.ok(productService.getLoans(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/loans/apply")
    public ResponseEntity<LoanResponse> applyLoan(@Valid @RequestBody LoanApplicationRequest req,
                                                  Authentication auth) {
        return ResponseEntity.ok(productService.applyLoan(req, authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/loans/{loanId}/pay-emi")
    public ResponseEntity<LoanResponse> payEmi(@PathVariable Long loanId,
                                               @Valid @RequestBody PayEmiRequest req,
                                               Authentication auth) {
        return ResponseEntity.ok(productService.payEmi(loanId, req, authService.getUserByUsername(auth.getName())));
    }

    @GetMapping("/loans/calculate-emi")
    public ResponseEntity<Map<String, Object>> calculateEmi(@RequestParam BigDecimal principal,
                                                            @RequestParam BigDecimal rate,
                                                            @RequestParam int months) {
        BigDecimal emi = ProductService.calculateEmi(principal, rate, months);
        BigDecimal totalPayable = emi.multiply(BigDecimal.valueOf(months));
        return ResponseEntity.ok(Map.of(
                "emi", emi,
                "totalPayable", totalPayable,
                "totalInterest", totalPayable.subtract(principal)
        ));
    }

    // --- FIXED DEPOSITS ---
    @GetMapping("/fixed-deposits")
    public ResponseEntity<List<FixedDepositResponse>> getFixedDeposits(Authentication auth) {
        return ResponseEntity.ok(productService.getFixedDeposits(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/fixed-deposits")
    public ResponseEntity<FixedDepositResponse> bookFd(@Valid @RequestBody FixedDepositRequest req,
                                                       Authentication auth) {
        return ResponseEntity.ok(productService.bookFd(req, authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/fixed-deposits/{fdId}/close")
    public ResponseEntity<FixedDepositResponse> closeFd(@PathVariable Long fdId, Authentication auth) {
        return ResponseEntity.ok(productService.closeFd(fdId, authService.getUserByUsername(auth.getName())));
    }

    // --- RECURRING DEPOSITS ---
    @GetMapping("/recurring-deposits")
    public ResponseEntity<List<RecurringDepositResponse>> getRecurringDeposits(Authentication auth) {
        return ResponseEntity.ok(productService.getRds(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/recurring-deposits")
    public ResponseEntity<RecurringDepositResponse> bookRd(@Valid @RequestBody RecurringDepositRequest req,
                                                           Authentication auth) {
        return ResponseEntity.ok(productService.bookRd(req, authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/recurring-deposits/{rdId}/pay")
    public ResponseEntity<RecurringDepositResponse> payRdInstallment(@PathVariable Long rdId, Authentication auth) {
        return ResponseEntity.ok(productService.payRdInstallment(rdId, authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/recurring-deposits/{rdId}/close")
    public ResponseEntity<RecurringDepositResponse> closeRd(@PathVariable Long rdId, Authentication auth) {
        return ResponseEntity.ok(productService.closeRd(rdId, authService.getUserByUsername(auth.getName())));
    }

    // --- VIRTUAL DEBIT CARDS ---
    @GetMapping("/cards")
    public ResponseEntity<List<DebitCardResponse>> getCards(Authentication auth) {
        return ResponseEntity.ok(productService.getCards(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/cards/issue")
    public ResponseEntity<DebitCardResponse> issueCard(@Valid @RequestBody DebitCardRequest req,
                                                       Authentication auth) {
        return ResponseEntity.ok(productService.issueCard(req, authService.getUserByUsername(auth.getName())));
    }

    @PatchMapping("/cards/{cardId}/toggle")
    public ResponseEntity<DebitCardResponse> toggleCard(@PathVariable Long cardId, Authentication auth) {
        return ResponseEntity.ok(productService.toggleCardStatus(cardId, authService.getUserByUsername(auth.getName())));
    }

    // --- NOTIFICATIONS ---
    @GetMapping("/notifications")
    public ResponseEntity<Map<String, Object>> getNotifications(Authentication auth) {
        return ResponseEntity.ok(Map.of(
                "items", notificationService.getMyNotifications(auth.getName()),
                "unreadCount", notificationService.getUnreadCount(auth.getName())
        ));
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<Map<String, String>> markNotificationRead(@PathVariable Long id, Authentication auth) {
        notificationService.markRead(id, auth.getName());
        return ResponseEntity.ok(Map.of("message", "Marked as read"));
    }

    @PatchMapping("/notifications/read-all")
    public ResponseEntity<Map<String, String>> markAllNotificationsRead(Authentication auth) {
        notificationService.markAllRead(auth.getName());
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }

    // --- SERVICE TICKETS ---
    @GetMapping("/tickets")
    public ResponseEntity<List<ServiceTicketResponse>> getTickets(Authentication auth) {
        return ResponseEntity.ok(productService.getTickets(authService.getUserByUsername(auth.getName())));
    }

    @PostMapping("/tickets")
    public ResponseEntity<ServiceTicketResponse> createTicket(@Valid @RequestBody ServiceTicketRequest req,
                                                              Authentication auth) {
        return ResponseEntity.ok(productService.createTicket(req, authService.getUserByUsername(auth.getName())));
    }
}
