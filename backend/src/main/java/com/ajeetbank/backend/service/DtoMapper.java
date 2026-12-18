package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.BankingDtos.*;
import com.ajeetbank.backend.dto.ProductDtos.*;
import com.ajeetbank.backend.entity.*;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DtoMapper {

    public CustomerResponse toCustomerResponse(Customer c, int accountCount) {
        return new CustomerResponse(
                c.getCustomerId(),
                c.getName(),
                c.getFatherName(),
                c.getDob(),
                c.getEmail(),
                c.getPhone(),
                c.getAddress(),
                c.getAadhaarNo(),
                c.getPanNo(),
                c.getNomineeName(),
                c.getNomineeRelation(),
                c.getKycStatus(),
                c.getCreatedAt(),
                accountCount
        );
    }

    public AccountResponse toAccountResponse(Account a) {
        boolean pinLocked = a.getPinLockedUntil() != null && a.getPinLockedUntil().isAfter(LocalDateTime.now());
        return new AccountResponse(
                a.getAccountNo(),
                a.getCustomer().getCustomerId(),
                a.getCustomer().getName(),
                a.getAccountType(),
                a.getBranchName(),
                a.getIfscCode(),
                a.getUpiId(),
                a.getBalance(),
                a.getStatus(),
                a.getInterestRate(),
                a.getDailyTransferLimit(),
                pinLocked,
                a.getCreatedAt()
        );
    }

    public TransactionResponse toTransactionResponse(BankTransaction t) {
        return new TransactionResponse(
                t.getTransactionId(),
                t.getReferenceNo(),
                t.getAccount().getAccountNo(),
                t.getCounterpartyAccountNo(),
                t.getTransactionType(),
                t.getAmount(),
                t.getBalanceAfter(),
                t.getDescription(),
                t.getCategory(),
                t.isFlagged(),
                t.getFlagReason(),
                t.getStatus(),
                t.getTransactionTime()
        );
    }

    public BeneficiaryResponse toBeneficiaryResponse(Beneficiary b) {
        return new BeneficiaryResponse(
                b.getId(),
                b.getBeneficiaryName(),
                b.getAccountNo(),
                b.getIfscCode(),
                b.getBankName(),
                b.getNickname(),
                b.getCreatedAt()
        );
    }

    public LoanResponse toLoanResponse(Loan l) {
        return new LoanResponse(
                l.getId(),
                l.getLoanNumber(),
                l.getCustomer().getCustomerId(),
                l.getCustomer().getName(),
                l.getLinkedAccountNo(),
                l.getLoanType(),
                l.getPrincipalAmount(),
                l.getInterestRate(),
                l.getTenureMonths(),
                l.getEmiAmount(),
                l.getRemainingBalance(),
                l.getPaidEmis(),
                l.getStatus(),
                l.getPurpose(),
                l.getAppliedAt(),
                l.getApprovedAt()
        );
    }

    public FixedDepositResponse toFdResponse(FixedDeposit fd) {
        return new FixedDepositResponse(
                fd.getId(),
                fd.getFdNumber(),
                fd.getCustomer().getCustomerId(),
                fd.getCustomer().getName(),
                fd.getSourceAccountNo(),
                fd.getPrincipalAmount(),
                fd.getInterestRate(),
                fd.getTenureMonths(),
                fd.getMaturityAmount(),
                fd.getStartDate(),
                fd.getMaturityDate(),
                fd.getStatus()
        );
    }

    public RecurringDepositResponse toRdResponse(RecurringDeposit rd) {
        return new RecurringDepositResponse(
                rd.getId(),
                rd.getRdNumber(),
                rd.getCustomer().getCustomerId(),
                rd.getCustomer().getName(),
                rd.getSourceAccountNo(),
                rd.getMonthlyInstallment(),
                rd.getInterestRate(),
                rd.getTenureMonths(),
                rd.getPaidInstallments(),
                rd.getTotalDeposited(),
                rd.getMaturityAmount(),
                rd.getNextDebitDate(),
                rd.getMaturityDate(),
                rd.getStatus()
        );
    }

    public ScheduledPaymentResponse toScheduledPaymentResponse(ScheduledPayment sp) {
        return new ScheduledPaymentResponse(
                sp.getId(),
                sp.getFromAccountNo(),
                sp.getToAccountNo(),
                sp.getBeneficiaryName(),
                sp.getAmount(),
                sp.getFrequency(),
                sp.getNextExecutionDate(),
                sp.getDescription(),
                sp.isActive()
        );
    }

    public DebitCardResponse toCardResponse(DebitCard card) {
        String num = card.getCardNumber();
        String masked = "XXXX XXXX XXXX " + num.substring(Math.max(0, num.length() - 4));
        return new DebitCardResponse(
                card.getId(),
                masked,
                card.getAccount().getAccountNo(),
                card.getHolderName(),
                card.getExpiryDate(),
                card.getCardNetwork(),
                card.getDailyLimit(),
                card.getStatus(),
                card.getIssuedAt()
        );
    }

    public AuditLogResponse toAuditLogResponse(AuditLog log) {
        return new AuditLogResponse(
                log.getId(),
                log.getActorUsername(),
                log.getActorRole(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDetails(),
                log.getTimestamp()
        );
    }

    public NotificationResponse toNotificationResponse(BankNotification n) {
        return new NotificationResponse(
                n.getId(),
                n.getTitle(),
                n.getMessage(),
                n.getType(),
                n.isRead(),
                n.getCreatedAt()
        );
    }

    public ServiceTicketResponse toTicketResponse(ServiceTicket t) {
        return new ServiceTicketResponse(
                t.getId(),
                t.getTicketNumber(),
                t.getCustomer().getCustomerId(),
                t.getCustomer().getName(),
                t.getTicketType(),
                t.getSubject(),
                t.getDescription(),
                t.getStatus(),
                t.getAdminRemarks(),
                t.getCreatedAt(),
                t.getResolvedAt()
        );
    }

    public LoginActivityResponse toLoginActivityResponse(LoginActivity la) {
        return new LoginActivityResponse(
                la.getId(),
                la.getUsername(),
                la.getRole(),
                la.getIpAddress(),
                la.getStatus(),
                la.getLoginTime()
        );
    }
}
