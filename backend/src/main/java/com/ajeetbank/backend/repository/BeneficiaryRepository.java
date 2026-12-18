package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.Beneficiary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long> {
    List<Beneficiary> findByCustomerCustomerIdOrderByCreatedAtDesc(Integer customerId);
    boolean existsByCustomerCustomerIdAndAccountNo(Integer customerId, Long accountNo);
}
