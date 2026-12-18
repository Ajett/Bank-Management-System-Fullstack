package com.ajeetbank.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "service_tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ticket_number", nullable = false, unique = true, length = 30)
    private String ticketNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "ticket_type", nullable = false, length = 40)
    private String ticketType; // CHEQUE_BOOK, CARD_UPGRADE, DISPUTE, ADDRESS_CHANGE, GENERAL

    @Column(nullable = false, length = 140)
    private String subject;

    @Column(nullable = false, length = 600)
    private String description;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "OPEN"; // OPEN, RESOLVED, REJECTED

    @Column(name = "admin_remarks", length = 300)
    private String adminRemarks;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
    }
}
