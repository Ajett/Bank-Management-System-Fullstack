package com.ajeetbank.backend.dto;

import com.ajeetbank.backend.enums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class BankingDtos {

    public record CustomerRequest(
            @NotBlank @Pattern(regexp = "[A-Za-z ]{3,50}", message = "Name must be 3-50 letters and spaces")
            String name,
            String fatherName,
            @NotNull LocalDate dob,
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits")
            String phone,
            @NotBlank String address,
            @NotBlank @Pattern(regexp = "\\d{12}", message = "Aadhaar must be 12 digits")
            String aadhaarNo,
            @NotBlank @Pattern(regexp = "[A-Z]{5}[0-9]{4}[A-Z]{1}", message = "Invalid PAN format")
            String panNo,
            String nomineeName,
            String nomineeRelation
    ) {}

    public record KycSubmitRequest(
            @NotBlank @Pattern(regexp = "\\d{12}", message = "Aadhaar must be 12 digits")
            String aadhaarNo,
            @NotBlank @Pattern(regexp = "[A-Z]{5}[0-9]{4}[A-Z]{1}", message = "Invalid PAN format")
            String panNo,
            @NotBlank(message = "Address is required")
            String address,
            String nomineeName,
            String nomineeRelation,
            boolean instantEkyc
    ) {}

    public record CustomerResponse(
            Integer customerId,
            String name,
            String fatherName,
            LocalDate dob,
            String email,
            String phone,
            String address,
            String aadhaarNo,
            String panNo,
            String nomineeName,
            String nomineeRelation,
            KycStatus kycStatus,
            LocalDateTime createdAt,
            int accountCount
    ) {}

    public record OpenAccountRequest(
            @NotNull(message = "Customer ID is required") Integer customerId,
            @NotNull(message = "Account type is required") AccountType accountType,
            @NotBlank(message = "Branch name is required") String branchName,
            @NotNull(message = "Initial balance is required")
            @DecimalMin(value = "0.00", message = "Initial balance must be >= 0")
            BigDecimal initialBalance,
            @NotBlank(message = "4-digit PIN is required")
            @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits")
            String pin
    ) {}

    public record AccountResponse(
            Long accountNo,
            Integer customerId,
            String customerName,
            AccountType accountType,
            String branchName,
            String ifscCode,
            String upiId,
            BigDecimal balance,
            AccountStatus status,
            BigDecimal interestRate,
            BigDecimal dailyTransferLimit,
            boolean pinLocked,
            LocalDateTime createdAt
    ) {}

    public record DepositWithdrawRequest(
            @NotNull(message = "Account number is required") Long accountNo,
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Amount must be at least 1.00")
            BigDecimal amount,
            String pin,
            String description,
            String category
    ) {}

    public record TransferRequest(
            @NotNull(message = "Sender account number is required") Long fromAccountNo,
            @NotNull(message = "Receiver account number is required") Long toAccountNo,
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Transfer amount must be at least 1.00")
            BigDecimal amount,
            @NotBlank(message = "4-digit PIN is required")
            @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits")
            String pin,
            String description,
            String category,
            String otp
    ) {}

    public record UpiPayRequest(
            @NotNull(message = "Sender account number is required") Long fromAccountNo,
            @NotBlank(message = "Recipient UPI ID is required") String recipientUpiId,
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Amount must be at least 1.00")
            BigDecimal amount,
            @NotBlank(message = "4-digit PIN is required")
            @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits")
            String pin,
            String description
    ) {}

    public record ChangePinRequest(
            @NotNull Long accountNo,
            @NotBlank @Pattern(regexp = "\\d{4}") String currentPin,
            @NotBlank @Pattern(regexp = "\\d{4}") String newPin
    ) {}

    public record TransactionResponse(
            Long transactionId,
            String referenceNo,
            Long accountNo,
            Long counterpartyAccountNo,
            TransactionType transactionType,
            BigDecimal amount,
            BigDecimal balanceAfter,
            String description,
            String category,
            boolean flagged,
            String flagReason,
            String status,
            LocalDateTime transactionTime
    ) {}

    public record AdminDashboardResponse(
            long totalCustomers,
            long verifiedKycCount,
            long pendingKycCount,
            long totalAccounts,
            long activeAccounts,
            long frozenAccounts,
            long closedAccounts,
            BigDecimal totalBankBalance,
            BigDecimal totalDeposits,
            BigDecimal totalWithdrawals,
            long pendingLoans,
            long activeLoans,
            long activeFixedDeposits,
            long flaggedTransactions,
            long openTickets
    ) {}
}
