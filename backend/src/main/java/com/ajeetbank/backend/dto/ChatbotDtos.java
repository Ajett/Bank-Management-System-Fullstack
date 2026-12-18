package com.ajeetbank.backend.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.List;

public class ChatbotDtos {

    public record ChatRequest(
            @NotBlank(message = "Message cannot be empty") String message
    ) {}

    public record ChatResponse(
            String reply,
            String intent,
            String providerUsed,
            List<String> suggestedActions,
            String actionHint,
            LocalDateTime timestamp
    ) {}

    public record ChatHistoryItem(
            Long id,
            String sender,
            String message,
            String intent,
            LocalDateTime timestamp
    ) {}
}
