package com.ajeetbank.backend.service;

import com.ajeetbank.backend.entity.AuditLog;
import com.ajeetbank.backend.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public void log(String actorUsername, String actorRole, String action, String entityType, String entityId, String details) {
        AuditLog log = AuditLog.builder()
                .actorUsername(actorUsername)
                .actorRole(actorRole)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .build();
        auditLogRepository.save(log);
    }
}
