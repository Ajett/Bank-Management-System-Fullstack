package com.ajeetbank.backend.controller;

import com.ajeetbank.backend.dto.AuthDtos.*;
import com.ajeetbank.backend.dto.ProductDtos.LoginActivityResponse;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpReq) {
        return ResponseEntity.ok(authService.login(request, extractClientIp(httpReq)));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterCustomerRequest request, HttpServletRequest httpReq) {
        return ResponseEntity.ok(authService.registerCustomer(request, extractClientIp(httpReq)));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(Authentication auth) {
        BankUser user = authService.getUserByUsername(auth.getName());
        return ResponseEntity.ok(Map.of(
                "username", user.getUsername(),
                "fullName", user.getFullName(),
                "role", user.getRole().name(),
                "customerId", user.getCustomer() != null ? user.getCustomer().getCustomerId() : "",
                "kycStatus", user.getCustomer() != null ? user.getCustomer().getKycStatus().name() : "VERIFIED"
        ));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication auth) {
        authService.changePassword(auth.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @GetMapping("/login-history")
    public ResponseEntity<List<LoginActivityResponse>> loginHistory(Authentication auth) {
        return ResponseEntity.ok(authService.getLoginHistory(auth.getName()));
    }

    private String extractClientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
