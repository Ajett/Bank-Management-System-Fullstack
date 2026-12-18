package com.ajeetbank.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "login_activities")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String username;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(name = "ip_address", length = 60)
    private String ipAddress;

    @Column(length = 40)
    private String status; // SUCCESS, FAILED

    @Column(name = "login_time", nullable = false, updatable = false)
    private LocalDateTime loginTime;

    @PrePersist
    protected void onCreate() {
        if (this.loginTime == null) this.loginTime = LocalDateTime.now();
    }
}
