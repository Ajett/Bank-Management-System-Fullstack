package com.ajeetbank.backend.dto;

import com.ajeetbank.backend.enums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ProductDtos {

    public record BeneficiaryRequest(
            @NotBlank(message = "Beneficiary name is required") String beneficiaryName,
            @NotNull(message = "Account number is required") Long accountNo,
            @NotBlank(message = "IFSC code is required") String ifscCode,
            @NotBlank(message = "Bank name is required") String bankName,
            String nickname
    ) {}

    public record BeneficiaryResponse(
            Long id,
            String beneficiaryName,
            Long accountNo,
            String ifscCode,
            String bankName,
            String nickname,
            LocalDateTime createdAt
    ) {}

    public record LoanApplicationRequest(
            @NotNull Long linkedAccountNo,
            @NotNull LoanType loanType,
            @NotNull @DecimalMin("5000.00") BigDecimal principalAmount,
            @NotNull @Min(3) @Max(360) Integer tenureMonths,
            @NotBlank String purpose
    ) {}

    public record LoanResponse(
            Long id,
            String loanNumber,
            Integer customerId,
            String customerName,
            Long linkedAccountNo,
            LoanType loanType,
            BigDecimal principalAmount,
            BigDecimal interestRate,
            Integer tenureMonths,
            BigDecimal emiAmount,
            BigDecimal remainingBalance,
            Integer paidEmis,
            LoanStatus status,
            String purpose,
            LocalDateTime appliedAt,
            LocalDateTime approvedAt
    ) {}

    public record PayEmiRequest(
            @NotBlank @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String pin
    ) {}

    public record FixedDepositRequest(
            @NotNull Long sourceAccountNo,
            @NotNull @DecimalMin("1000.00") BigDecimal principalAmount,
            @NotNull @Min(3) @Max(120) Integer tenureMonths,
            @NotBlank @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String pin
    ) {}

    public record FixedDepositResponse(
            Long id,
            String fdNumber,
            Integer customerId,
            String customerName,
            Long sourceAccountNo,
            BigDecimal principalAmount,
            BigDecimal interestRate,
            Integer tenureMonths,
            BigDecimal maturityAmount,
            LocalDate startDate,
            LocalDate maturityDate,
            FdStatus status
    ) {}

    public record DebitCardRequest(
            @NotNull Long accountNo,
            String cardNetwork
    ) {}

    public record DebitCardResponse(
            Long id,
            String maskedCardNumber,
            Long accountNo,
            String holderName,
            String expiryDate,
            String cardNetwork,
            BigDecimal dailyLimit,
            CardStatus status,
            LocalDateTime issuedAt
    ) {}

    public record AuditLogResponse(
            Long id,
            String actorUsername,
            String actorRole,
            String action,
            String entityType,
            String entityId,
            String details,
            LocalDateTime timestamp
    ) {}

    public record RecurringDepositRequest(
            @NotNull Long sourceAccountNo,
            @NotNull @DecimalMin("500.00") BigDecimal monthlyInstallment,
            @NotNull @Min(6) @Max(120) Integer tenureMonths,
            @NotBlank @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String pin
    ) {}

    public record RecurringDepositResponse(
            Long id,
            String rdNumber,
            Integer customerId,
            String customerName,
            Long sourceAccountNo,
            BigDecimal monthlyInstallment,
            BigDecimal interestRate,
            Integer tenureMonths,
            Integer paidInstallments,
            BigDecimal totalDeposited,
            BigDecimal maturityAmount,
            LocalDate nextDebitDate,
            LocalDate maturityDate,
            FdStatus status
    ) {}

    public record ScheduledPaymentRequest(
            @NotNull Long fromAccountNo,
            @NotNull Long toAccountNo,
            @NotBlank String beneficiaryName,
            @NotNull @DecimalMin("1.00") BigDecimal amount,
            @NotBlank String frequency,
            @NotNull LocalDate nextExecutionDate,
            String description
    ) {}

    public record ScheduledPaymentResponse(
            Long id,
            Long fromAccountNo,
            Long toAccountNo,
            String beneficiaryName,
            BigDecimal amount,
            String frequency,
            LocalDate nextExecutionDate,
            String description,
            boolean active
    ) {}

    public record NotificationResponse(
            Long id,
            String title,
            String message,
            String type,
            boolean read,
            LocalDateTime createdAt
    ) {}

    public record ServiceTicketRequest(
            @NotBlank String ticketType,
            @NotBlank String subject,
            @NotBlank String description
    ) {}

    public record ServiceTicketResolveRequest(
            @NotBlank String status,
            String adminRemarks
    ) {}

    public record ServiceTicketResponse(
            Long id,
            String ticketNumber,
            Integer customerId,
            String customerName,
            String ticketType,
            String subject,
            String description,
            String status,
            String adminRemarks,
            LocalDateTime createdAt,
            LocalDateTime resolvedAt
    ) {}

    public record LoginActivityResponse(
            Long id,
            String username,
            String role,
            String ipAddress,
            String status,
            LocalDateTime loginTime
    ) {}
}
