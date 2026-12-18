package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.DebitCard;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DebitCardRepository extends JpaRepository<DebitCard, Long> {
    List<DebitCard> findByAccountCustomerCustomerIdOrderByIssuedAtDesc(Integer customerId);
    List<DebitCard> findByAccountAccountNo(Long accountNo);
}
