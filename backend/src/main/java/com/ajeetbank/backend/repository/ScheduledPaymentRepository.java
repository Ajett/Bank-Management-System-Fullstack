package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.ScheduledPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ScheduledPaymentRepository extends JpaRepository<ScheduledPayment, Long> {
    List<ScheduledPayment> findByCustomerCustomerIdOrderByCreatedAtDesc(Integer customerId);
    List<ScheduledPayment> findByActiveTrueAndNextExecutionDateLessThanEqual(LocalDate date);
}
