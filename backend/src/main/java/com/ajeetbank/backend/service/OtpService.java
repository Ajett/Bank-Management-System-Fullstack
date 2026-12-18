package com.ajeetbank.backend.service;

import com.ajeetbank.backend.exception.BadRequestException;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private record OtpEntry(String code, LocalDateTime expiresAt) {}

    private final Map<String, OtpEntry> store = new ConcurrentHashMap<>();

    public String generateOtp(String username, String purpose) {
        String code = String.format("%06d", RANDOM.nextInt(900000) + 100000);
        store.put(key(username, purpose), new OtpEntry(code, LocalDateTime.now().plusMinutes(5)));
        return code;
    }

    public void verifyOtp(String username, String purpose, String providedCode) {
        if (providedCode == null || providedCode.isBlank()) {
            throw new BadRequestException("6-digit OTP is required for high-value transfers (₹25,000+).");
        }
        OtpEntry entry = store.get(key(username, purpose));
        if (entry == null || entry.expiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("OTP has expired or was not requested. Please request a fresh OTP.");
        }
        if (!entry.code().equals(providedCode.trim())) {
            throw new BadRequestException("Invalid OTP entered.");
        }
        store.remove(key(username, purpose));
    }

    private String key(String username, String purpose) {
        return username.toLowerCase() + ":" + purpose.toUpperCase();
    }
}
