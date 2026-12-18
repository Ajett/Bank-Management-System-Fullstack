package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.ServiceTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ServiceTicketRepository extends JpaRepository<ServiceTicket, Long> {
    List<ServiceTicket> findByCustomerCustomerIdOrderByCreatedAtDesc(Integer customerId);
    List<ServiceTicket> findAllByOrderByCreatedAtDesc();
    long countByStatus(String status);
}
