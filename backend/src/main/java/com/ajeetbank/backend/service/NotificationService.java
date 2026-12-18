package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.ProductDtos.NotificationResponse;
import com.ajeetbank.backend.entity.BankNotification;
import com.ajeetbank.backend.exception.ResourceNotFoundException;
import com.ajeetbank.backend.exception.UnauthorizedActionException;
import com.ajeetbank.backend.repository.BankNotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final BankNotificationRepository notificationRepository;
    private final DtoMapper mapper;

    public void notify(String username, String title, String message, String type) {
        if (username == null || username.isBlank()) return;
        BankNotification n = BankNotification.builder()
                .username(username)
                .title(title)
                .message(message)
                .type(type != null ? type : "INFO")
                .read(false)
                .build();
        notificationRepository.save(n);
    }

    public List<NotificationResponse> getMyNotifications(String username) {
        return notificationRepository.findTop30ByUsernameOrderByCreatedAtDesc(username)
                .stream().map(mapper::toNotificationResponse).toList();
    }

    public long getUnreadCount(String username) {
        return notificationRepository.countByUsernameAndReadFalse(username);
    }

    @Transactional
    public void markRead(Long id, String username) {
        BankNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUsername().equals(username)) {
            throw new UnauthorizedActionException("Access denied.");
        }
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void markAllRead(String username) {
        List<BankNotification> unread = notificationRepository.findByUsernameAndReadFalse(username);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }
}
