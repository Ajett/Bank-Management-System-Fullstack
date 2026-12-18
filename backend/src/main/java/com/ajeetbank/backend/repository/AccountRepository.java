package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.Account;
import com.ajeetbank.backend.enums.AccountStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {

    List<Account> findByCustomerCustomerIdOrderByCreatedAtDesc(Integer customerId);

    List<Account> findAllByOrderByCreatedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Account a WHERE a.accountNo = :accountNo")
    Optional<Account> findByIdWithLock(@Param("accountNo") Long accountNo);

    @Query("SELECT MAX(a.accountNo) FROM Account a")
    Optional<Long> findMaxAccountNo();

    long countByStatus(AccountStatus status);

    @Query("SELECT COALESCE(SUM(a.balance), 0) FROM Account a WHERE a.status <> 'CLOSED'")
    BigDecimal getTotalBankBalance();

    List<Account> findByStatus(AccountStatus status);

    Optional<Account> findByUpiId(String upiId);
}
