package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.Loan;
import com.ajeetbank.backend.enums.LoanStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    List<Loan> findByCustomerCustomerIdOrderByAppliedAtDesc(Integer customerId);
    List<Loan> findAllByOrderByAppliedAtDesc();
    long countByStatus(LoanStatus status);
}
