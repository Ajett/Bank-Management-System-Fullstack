package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.AuthDtos.*;
import com.ajeetbank.backend.dto.ProductDtos.LoginActivityResponse;
import com.ajeetbank.backend.entity.Account;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.entity.Customer;
import com.ajeetbank.backend.entity.LoginActivity;
import com.ajeetbank.backend.enums.AccountType;
import com.ajeetbank.backend.enums.KycStatus;
import com.ajeetbank.backend.enums.Role;
import com.ajeetbank.backend.exception.BadRequestException;
import com.ajeetbank.backend.exception.DuplicateResourceException;
import com.ajeetbank.backend.exception.ResourceNotFoundException;
import com.ajeetbank.backend.repository.BankUserRepository;
import com.ajeetbank.backend.repository.CustomerRepository;
import com.ajeetbank.backend.repository.LoginActivityRepository;
import com.ajeetbank.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final BankUserRepository bankUserRepository;
    private final CustomerRepository customerRepository;
    private final LoginActivityRepository loginActivityRepository;
    private final AccountService accountService;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final DtoMapper mapper;

    public AuthResponse login(LoginRequest request, String ipAddress) {
        String username = request.username().trim().toLowerCase();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, request.password())
            );
        } catch (BadCredentialsException ex) {
            loginActivityRepository.save(LoginActivity.builder()
                    .username(username)
                    .role("UNKNOWN")
                    .ipAddress(ipAddress)
                    .status("FAILED")
                    .build());
            throw ex;
        }

        BankUser user = bankUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        UserDetails userDetails = userDetailsService.loadUserByUsername(username);
        Integer customerId = user.getCustomer() != null ? user.getCustomer().getCustomerId() : null;
        String kycStatus = user.getCustomer() != null ? user.getCustomer().getKycStatus().name() : "VERIFIED";
        String token = jwtService.generateToken(userDetails, user.getRole().name(), customerId);

        loginActivityRepository.save(LoginActivity.builder()
                .username(username)
                .role(user.getRole().name())
                .ipAddress(ipAddress)
                .status("SUCCESS")
                .build());

        auditService.log(username, user.getRole().name(), "LOGIN", "AUTH", username, "User logged in from " + ipAddress);
        return new AuthResponse(token, user.getUsername(), user.getFullName(), user.getRole().name(), customerId, kycStatus);
    }

    @Transactional
    public AuthResponse registerCustomer(RegisterCustomerRequest req, String ipAddress) {
        validateAdultDob(req.dob());

        String email = req.email().trim().toLowerCase();
        String pan = req.panNo().trim().toUpperCase();

        if (bankUserRepository.existsByUsername(email) || customerRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered.");
        }
        if (customerRepository.existsByPhone(req.phone())) {
            throw new DuplicateResourceException("Phone number is already registered.");
        }
        if (customerRepository.existsByAadhaarNo(req.aadhaarNo())) {
            throw new DuplicateResourceException("Aadhaar number is already registered.");
        }
        if (customerRepository.existsByPanNo(pan)) {
            throw new DuplicateResourceException("PAN number is already registered.");
        }

        Customer customer = new Customer();
        customer.setName(req.name().trim());
        customer.setFatherName(req.fatherName() != null ? req.fatherName().trim() : null);
        customer.setDob(req.dob());
        customer.setEmail(email);
        customer.setPhone(req.phone().trim());
        customer.setAddress(req.address().trim());
        customer.setAadhaarNo(req.aadhaarNo().trim());
        customer.setPanNo(pan);
        customer.setNomineeName(req.nomineeName() != null ? req.nomineeName().trim() : null);
        customer.setNomineeRelation(req.nomineeRelation() != null ? req.nomineeRelation().trim() : null);
        customer.setKycStatus(KycStatus.PENDING);

        Customer savedCustomer = customerRepository.save(customer);

        BankUser user = new BankUser();
        user.setUsername(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(savedCustomer.getName());
        user.setRole(Role.CUSTOMER);
        user.setCustomer(savedCustomer);
        user.setEnabled(true);
        bankUserRepository.save(user);

        AccountType accType = AccountType.SAVINGS;
        if (req.accountType() != null && !req.accountType().isBlank()) {
            accType = AccountType.valueOf(req.accountType().trim().toUpperCase());
        }
        String branch = (req.branchName() != null && !req.branchName().isBlank())
                ? req.branchName().trim() : "Main Branch - New Delhi";
        BigDecimal initialDeposit = req.initialDeposit() != null ? req.initialDeposit() : BigDecimal.ZERO;

        Account createdAccount = accountService.createAccountInternal(
                savedCustomer, accType, branch, initialDeposit, req.initialPin(), email, "CUSTOMER"
        );

        loginActivityRepository.save(LoginActivity.builder()
                .username(email)
                .role("CUSTOMER")
                .ipAddress(ipAddress)
                .status("SUCCESS")
                .build());

        notificationService.notify(
                email,
                "Welcome to Ajeet Bank!",
                "Account " + createdAccount.getAccountNo() + " opened with UPI ID " + createdAccount.getUpiId() + ". Complete e-KYC under Profile & Security.",
                "SUCCESS"
        );

        auditService.log(email, "CUSTOMER", "REGISTER", "CUSTOMER",
                String.valueOf(savedCustomer.getCustomerId()),
                "Self-registered with initial account " + createdAccount.getAccountNo());

        UserDetails userDetails = userDetailsService.loadUserByUsername(email);
        String token = jwtService.generateToken(userDetails, Role.CUSTOMER.name(), savedCustomer.getCustomerId());
        return new AuthResponse(token, email, savedCustomer.getName(), Role.CUSTOMER.name(),
                savedCustomer.getCustomerId(), savedCustomer.getKycStatus().name());
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest req) {
        BankUser user = bankUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        bankUserRepository.save(user);
        notificationService.notify(username, "Security Update", "Your NetBanking login password was changed.", "INFO");
        auditService.log(username, user.getRole().name(), "CHANGE_PASSWORD", "AUTH", username, "Password updated");
    }

    public List<LoginActivityResponse> getLoginHistory(String username) {
        return loginActivityRepository.findTop15ByUsernameOrderByLoginTimeDesc(username)
                .stream().map(mapper::toLoginActivityResponse).toList();
    }

    public BankUser getUserByUsername(String username) {
        return bankUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private void validateAdultDob(LocalDate dob) {
        if (dob.isAfter(LocalDate.now())) {
            throw new BadRequestException("Date of birth cannot be in the future.");
        }
        if (Period.between(dob, LocalDate.now()).getYears() < 18) {
            throw new BadRequestException("Customer must be at least 18 years old.");
        }
    }
}
