package com.ajeetbank.backend.controller;

import com.ajeetbank.backend.dto.BankingDtos.*;
import com.ajeetbank.backend.dto.ProductDtos.*;
import com.ajeetbank.backend.enums.AccountStatus;
import com.ajeetbank.backend.enums.KycStatus;
import com.ajeetbank.backend.repository.AuditLogRepository;
import com.ajeetbank.backend.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final CustomerService customerService;
    private final AccountService accountService;
    private final TransactionService transactionService;
    private final ProductService productService;
    private final ScheduledBankingJobs scheduledBankingJobs;
    private final AuditLogRepository auditLogRepository;
    private final DtoMapper mapper;

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> dashboard() {
        return ResponseEntity.ok(transactionService.getAdminDashboard());
    }

    // --- CUSTOMERS ---
    @GetMapping("/customers")
    public ResponseEntity<List<CustomerResponse>> getCustomers(@RequestParam(required = false) String q) {
        return ResponseEntity.ok(customerService.searchCustomers(q));
    }

    @GetMapping("/customers/{id}")
    public ResponseEntity<CustomerResponse> getCustomer(@PathVariable Integer id) {
        return ResponseEntity.ok(customerService.getCustomerById(id));
    }

    @PostMapping("/customers")
    public ResponseEntity<CustomerResponse> createCustomer(@Valid @RequestBody CustomerRequest req, Authentication auth) {
        return ResponseEntity.ok(customerService.createCustomer(req, auth.getName()));
    }

    @PutMapping("/customers/{id}")
    public ResponseEntity<CustomerResponse> updateCustomer(@PathVariable Integer id,
                                                           @Valid @RequestBody CustomerRequest req,
                                                           Authentication auth) {
        return ResponseEntity.ok(customerService.updateCustomer(id, req, auth.getName()));
    }

    @PatchMapping("/customers/{id}/kyc")
    public ResponseEntity<CustomerResponse> updateKyc(@PathVariable Integer id,
                                                      @RequestParam KycStatus status,
                                                      Authentication auth) {
        return ResponseEntity.ok(customerService.updateKycStatus(id, status, auth.getName()));
    }

    @DeleteMapping("/customers/{id}")
    public ResponseEntity<Map<String, String>> deleteCustomer(@PathVariable Integer id, Authentication auth) {
        customerService.deleteCustomer(id, auth.getName());
        return ResponseEntity.ok(Map.of("message", "Customer deleted successfully."));
    }

    // --- ACCOUNTS ---
    @GetMapping("/accounts")
    public ResponseEntity<List<AccountResponse>> getAllAccounts() {
        return ResponseEntity.ok(accountService.getAllAccounts());
    }

    @PostMapping("/accounts")
    public ResponseEntity<AccountResponse> openAccount(@Valid @RequestBody OpenAccountRequest req, Authentication auth) {
        return ResponseEntity.ok(accountService.openAccount(req, auth.getName(), "ADMIN"));
    }

    @PatchMapping("/accounts/{accountNo}/status")
    public ResponseEntity<AccountResponse> updateAccountStatus(@PathVariable Long accountNo,
                                                               @RequestParam AccountStatus status,
                                                               Authentication auth) {
        return ResponseEntity.ok(accountService.updateAccountStatus(accountNo, status, auth.getName()));
    }

    @PostMapping("/accounts/{accountNo}/unlock-pin")
    public ResponseEntity<AccountResponse> unlockPin(@PathVariable Long accountNo, Authentication auth) {
        return ResponseEntity.ok(accountService.unlockAccountPin(accountNo, auth.getName()));
    }

    // --- INTEREST RUN & SCHEDULED JOBS ---
    @PostMapping("/interest/credit")
    public ResponseEntity<Map<String, Object>> creditInterest(Authentication auth) {
        int count = transactionService.creditMonthlyInterest(auth.getName());
        return ResponseEntity.ok(Map.of(
                "message", "Monthly interest credited to " + count + " active accounts.",
                "accountsCredited", count
        ));
    }

    @PostMapping("/scheduler/run")
    public ResponseEntity<Map<String, Object>> runDueAutomations() {
        int count = scheduledBankingJobs.executeDueInstructions();
        return ResponseEntity.ok(Map.of(
                "message", "Executed " + count + " due standing instructions / RD debits.",
                "executedCount", count
        ));
    }

    // --- FRAUD / FLAGGED TRANSACTIONS ---
    @GetMapping("/fraud-alerts")
    public ResponseEntity<List<TransactionResponse>> getFlaggedTransactions() {
        return ResponseEntity.ok(transactionService.getFlaggedTransactions());
    }

    @PatchMapping("/fraud-alerts/{txId}/clear")
    public ResponseEntity<TransactionResponse> clearFraudFlag(@PathVariable Long txId, Authentication auth) {
        return ResponseEntity.ok(transactionService.clearFlag(txId, auth.getName()));
    }

    // --- LOANS APPROVAL ---
    @PatchMapping("/loans/{loanId}/decision")
    public ResponseEntity<LoanResponse> decideLoan(@PathVariable Long loanId,
                                                   @RequestParam boolean approve,
                                                   Authentication auth) {
        return ResponseEntity.ok(productService.approveOrRejectLoan(loanId, approve, auth.getName()));
    }

    // --- SERVICE TICKETS ---
    @PatchMapping("/tickets/{ticketId}/resolve")
    public ResponseEntity<ServiceTicketResponse> resolveTicket(@PathVariable Long ticketId,
                                                               @Valid @RequestBody ServiceTicketResolveRequest req,
                                                               Authentication auth) {
        return ResponseEntity.ok(productService.resolveTicket(ticketId, req, auth.getName()));
    }

    // --- AUDIT LOGS ---
    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogResponse>> getAuditLogs() {
        return ResponseEntity.ok(auditLogRepository.findTop100ByOrderByTimestampDesc()
                .stream().map(mapper::toAuditLogResponse).toList());
    }
}
