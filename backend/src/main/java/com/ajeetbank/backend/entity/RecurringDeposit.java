package com.ajeetbank.backend.entity;

import com.ajeetbank.backend.enums.FdStatus;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "recurring_deposits")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecurringDeposit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rd_number", nullable = false, unique = true, length = 30)
    private String rdNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "source_account_no", nullable = false)
    private Long sourceAccountNo;

    @Column(name = "monthly_installment", nullable = false, precision = 15, scale = 2)
    private BigDecimal monthlyInstallment;

    @Column(name = "interest_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal interestRate;

    @Column(name = "tenure_months", nullable = false)
    private Integer tenureMonths;

    @Builder.Default
    @Column(name = "paid_installments", nullable = false)
    private Integer paidInstallments = 1;

    @Column(name = "total_deposited", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalDeposited;

    @Column(name = "maturity_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal maturityAmount;

    @Column(name = "next_debit_date", nullable = false)
    private LocalDate nextDebitDate;

    @Column(name = "maturity_date", nullable = false)
    private LocalDate maturityDate;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private FdStatus status = FdStatus.ACTIVE;
}
