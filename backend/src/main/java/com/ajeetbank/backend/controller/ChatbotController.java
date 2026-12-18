package com.ajeetbank.backend.controller;

import com.ajeetbank.backend.dto.ChatbotDtos.*;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.service.AiChatbotService;
import com.ajeetbank.backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
public class ChatbotController {

    private final AiChatbotService chatbotService;
    private final AuthService authService;

    @PostMapping("/message")
    public ResponseEntity<ChatResponse> sendMessage(@Valid @RequestBody ChatRequest req, Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(chatbotService.chat(req.message(), user));
    }

    @GetMapping("/history")
    public ResponseEntity<List<ChatHistoryItem>> getHistory(Authentication auth) {
        return ResponseEntity.ok(chatbotService.getHistory(auth.getName()));
    }

    @DeleteMapping("/history")
    public ResponseEntity<Map<String, String>> clearHistory(Authentication auth) {
        chatbotService.clearHistory(auth.getName());
        return ResponseEntity.ok(Map.of("message", "Chat history cleared."));
    }
}
