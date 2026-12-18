package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.LoginActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LoginActivityRepository extends JpaRepository<LoginActivity, Long> {
    List<LoginActivity> findTop15ByUsernameOrderByLoginTimeDesc(String username);
}
