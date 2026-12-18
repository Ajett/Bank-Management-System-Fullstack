package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.FixedDeposit;
import com.ajeetbank.backend.enums.FdStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FixedDepositRepository extends JpaRepository<FixedDeposit, Long> {
    List<FixedDeposit> findByCustomerCustomerIdOrderByStartDateDesc(Integer customerId);
    List<FixedDeposit> findAllByOrderByStartDateDesc();
    long countByStatus(FdStatus status);
}
