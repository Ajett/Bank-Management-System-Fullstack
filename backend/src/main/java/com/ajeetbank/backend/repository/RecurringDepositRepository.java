package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.RecurringDeposit;
import com.ajeetbank.backend.enums.FdStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface RecurringDepositRepository extends JpaRepository<RecurringDeposit, Long> {
    List<RecurringDeposit> findByCustomerCustomerIdOrderByIdDesc(Integer customerId);
    List<RecurringDeposit> findByStatusAndNextDebitDateLessThanEqual(FdStatus status, LocalDate date);
}
