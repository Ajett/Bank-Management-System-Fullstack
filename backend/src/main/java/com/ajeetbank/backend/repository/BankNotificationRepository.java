package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.BankNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BankNotificationRepository extends JpaRepository<BankNotification, Long> {
    List<BankNotification> findTop30ByUsernameOrderByCreatedAtDesc(String username);
    long countByUsernameAndReadFalse(String username);
    List<BankNotification> findByUsernameAndReadFalse(String username);
}
