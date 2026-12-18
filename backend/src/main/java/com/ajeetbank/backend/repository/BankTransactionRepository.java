package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.BankTransaction;
import com.ajeetbank.backend.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BankTransactionRepository extends JpaRepository<BankTransaction, Long> {

    List<BankTransaction> findByAccountAccountNoOrderByTransactionTimeDesc(Long accountNo);

    List<BankTransaction> findByAccountCustomerCustomerIdOrderByTransactionTimeDesc(Integer customerId);

    List<BankTransaction> findTop50ByOrderByTransactionTimeDesc();

    Optional<BankTransaction> findByReferenceNo(String referenceNo);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM BankTransaction t " +
           "WHERE t.account.accountNo = :accountNo " +
           "AND t.transactionType IN :types " +
           "AND t.transactionTime >= :since")
    BigDecimal sumAmountSince(@Param("accountNo") Long accountNo,
                              @Param("types") List<TransactionType> types,
                              @Param("since") LocalDateTime since);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM BankTransaction t WHERE t.transactionType = :type")
    BigDecimal sumByTransactionType(@Param("type") TransactionType type);

    List<BankTransaction> findByFlaggedTrueOrderByTransactionTimeDesc();

    long countByFlaggedTrue();
}
