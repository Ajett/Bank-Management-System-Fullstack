package com.ajeetbank.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record RegisterCustomerRequest(
            @NotBlank(message = "Name is required")
            @Pattern(regexp = "[A-Za-z ]{3,50}", message = "Name must be 3-50 letters and spaces")
            String name,

            @Pattern(regexp = "^$|^[A-Za-z ]{3,50}$", message = "Father name must be 3-50 letters")
            String fatherName,

            @NotNull(message = "Date of birth is required")
            LocalDate dob,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Phone is required")
            @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits")
            String phone,

            @NotBlank(message = "Address is required")
            String address,

            @NotBlank(message = "Aadhaar is required")
            @Pattern(regexp = "\\d{12}", message = "Aadhaar must be 12 digits")
            String aadhaarNo,

            @NotBlank(message = "PAN is required")
            @Pattern(regexp = "[A-Z]{5}[0-9]{4}[A-Z]{1}", message = "Invalid PAN format (e.g. ABCDE1234F)")
            String panNo,

            String nomineeName,
            String nomineeRelation,

            @NotBlank(message = "Password is required")
            @Size(min = 6, message = "Password must be at least 6 characters")
            String password,

            @NotBlank(message = "4-digit PIN is required")
            @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits")
            String initialPin,

            String accountType,
            String branchName,
            @DecimalMin(value = "0.00", message = "Initial deposit cannot be negative")
            BigDecimal initialDeposit
    ) {}

    public record AuthResponse(
            String token,
            String username,
            String fullName,
            String role,
            Integer customerId,
            String kycStatus
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required") @Size(min = 6) String newPassword
    ) {}
}
