package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop30ByUsernameOrderByTimestampAsc(String username);
    void deleteByUsername(String username);
}
