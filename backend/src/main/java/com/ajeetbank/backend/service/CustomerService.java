package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.BankingDtos.CustomerRequest;
import com.ajeetbank.backend.dto.BankingDtos.CustomerResponse;
import com.ajeetbank.backend.dto.BankingDtos.KycSubmitRequest;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.entity.Customer;
import com.ajeetbank.backend.enums.KycStatus;
import com.ajeetbank.backend.enums.Role;
import com.ajeetbank.backend.exception.BadRequestException;
import com.ajeetbank.backend.exception.DuplicateResourceException;
import com.ajeetbank.backend.exception.ResourceNotFoundException;
import com.ajeetbank.backend.repository.AccountRepository;
import com.ajeetbank.backend.repository.BankUserRepository;
import com.ajeetbank.backend.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;
    private final BankUserRepository bankUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Transactional
    public CustomerResponse createCustomer(CustomerRequest req, String actorUsername) {
        validateDob(req.dob());
        String email = req.email().trim().toLowerCase();
        String pan = req.panNo().trim().toUpperCase();

        if (customerRepository.existsByEmail(email) || bankUserRepository.existsByUsername(email)) {
            throw new DuplicateResourceException("Email already exists.");
        }
        if (customerRepository.existsByPhone(req.phone())) {
            throw new DuplicateResourceException("Phone already exists.");
        }
        if (customerRepository.existsByAadhaarNo(req.aadhaarNo())) {
            throw new DuplicateResourceException("Aadhaar already exists.");
        }
        if (customerRepository.existsByPanNo(pan)) {
            throw new DuplicateResourceException("PAN already exists.");
        }

        Customer c = new Customer();
        applyFields(c, req, email, pan);
        c.setKycStatus(KycStatus.VERIFIED);
        Customer saved = customerRepository.save(c);

        // Auto-provision portal login with default password Customer@123
        BankUser user = new BankUser();
        user.setUsername(email);
        user.setPasswordHash(passwordEncoder.encode("Customer@123"));
        user.setFullName(saved.getName());
        user.setRole(Role.CUSTOMER);
        user.setCustomer(saved);
        user.setEnabled(true);
        bankUserRepository.save(user);

        auditService.log(actorUsername, "ADMIN", "CREATE_CUSTOMER", "CUSTOMER",
                String.valueOf(saved.getCustomerId()), "Created customer " + saved.getName());
        return mapper.toCustomerResponse(saved, 0);
    }

    public List<CustomerResponse> getAllCustomers() {
        return customerRepository.findAll().stream()
                .map(c -> mapper.toCustomerResponse(c, accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(c.getCustomerId()).size()))
                .toList();
    }

    public List<CustomerResponse> searchCustomers(String query) {
        if (query == null || query.isBlank()) {
            return getAllCustomers();
        }
        return customerRepository.searchCustomers(query.trim()).stream()
                .map(c -> mapper.toCustomerResponse(c, accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(c.getCustomerId()).size()))
                .toList();
    }

    public CustomerResponse getCustomerById(Integer id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
        int count = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(id).size();
        return mapper.toCustomerResponse(c, count);
    }

    @Transactional
    public CustomerResponse updateCustomer(Integer id, CustomerRequest req, String actorUsername) {
        validateDob(req.dob());
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));

        String email = req.email().trim().toLowerCase();
        String pan = req.panNo().trim().toUpperCase();

        if (customerRepository.existsByEmailAndCustomerIdNot(email, id)) {
            throw new DuplicateResourceException("Email already belongs to another customer.");
        }
        if (customerRepository.existsByPhoneAndCustomerIdNot(req.phone(), id)) {
            throw new DuplicateResourceException("Phone already belongs to another customer.");
        }
        if (customerRepository.existsByAadhaarNoAndCustomerIdNot(req.aadhaarNo(), id)) {
            throw new DuplicateResourceException("Aadhaar already belongs to another customer.");
        }
        if (customerRepository.existsByPanNoAndCustomerIdNot(pan, id)) {
            throw new DuplicateResourceException("PAN already belongs to another customer.");
        }

        applyFields(c, req, email, pan);
        Customer saved = customerRepository.save(c);

        bankUserRepository.findByCustomerCustomerId(id).ifPresent(user -> {
            user.setFullName(saved.getName());
            user.setUsername(email);
            bankUserRepository.save(user);
        });

        auditService.log(actorUsername, "ADMIN", "UPDATE_CUSTOMER", "CUSTOMER",
                String.valueOf(id), "Updated customer profile");
        int count = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(id).size();
        return mapper.toCustomerResponse(saved, count);
    }

    @Transactional
    public CustomerResponse updateKycStatus(Integer id, KycStatus kycStatus, String actorUsername) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
        c.setKycStatus(kycStatus);
        Customer saved = customerRepository.save(c);
        notificationService.notify(saved.getEmail(), "KYC Status Updated",
                "Your KYC verification status is now " + kycStatus + ".",
                kycStatus == KycStatus.VERIFIED ? "SUCCESS" : "WARNING");
        auditService.log(actorUsername, "ADMIN", "UPDATE_KYC", "CUSTOMER",
                String.valueOf(id), "KYC status set to " + kycStatus);
        int count = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(id).size();
        return mapper.toCustomerResponse(saved, count);
    }

    @Transactional
    public CustomerResponse submitCustomerKyc(Integer id, KycSubmitRequest req, String actorUsername) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));

        String pan = req.panNo().trim().toUpperCase();
        String aadhaar = req.aadhaarNo().trim();

        if (customerRepository.existsByAadhaarNoAndCustomerIdNot(aadhaar, id)) {
            throw new DuplicateResourceException("Aadhaar already belongs to another customer.");
        }
        if (customerRepository.existsByPanNoAndCustomerIdNot(pan, id)) {
            throw new DuplicateResourceException("PAN already belongs to another customer.");
        }

        c.setAadhaarNo(aadhaar);
        c.setPanNo(pan);
        c.setAddress(req.address().trim());
        if (req.nomineeName() != null && !req.nomineeName().isBlank()) {
            c.setNomineeName(req.nomineeName().trim());
        }
        if (req.nomineeRelation() != null && !req.nomineeRelation().isBlank()) {
            c.setNomineeRelation(req.nomineeRelation().trim());
        }

        c.setKycStatus(req.instantEkyc() ? KycStatus.VERIFIED : KycStatus.PENDING);
        Customer saved = customerRepository.save(c);
        auditService.log(actorUsername, "CUSTOMER",
                req.instantEkyc() ? "EKYC_VERIFIED" : "KYC_SUBMITTED",
                "CUSTOMER", String.valueOf(id),
                req.instantEkyc() ? "Completed instant Aadhaar/PAN e-KYC verification" : "Submitted KYC for branch review");
        int count = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(id).size();
        return mapper.toCustomerResponse(saved, count);
    }

    @Transactional
    public void deleteCustomer(Integer id, String actorUsername) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
        if (!accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(id).isEmpty()) {
            throw new BadRequestException("Cannot delete customer with existing accounts. Close/remove accounts first.");
        }
        bankUserRepository.findByCustomerCustomerId(id).ifPresent(bankUserRepository::delete);
        customerRepository.delete(c);
        auditService.log(actorUsername, "ADMIN", "DELETE_CUSTOMER", "CUSTOMER",
                String.valueOf(id), "Deleted customer " + c.getName());
    }

    private void applyFields(Customer c, CustomerRequest req, String email, String pan) {
        c.setName(req.name().trim());
        c.setFatherName(req.fatherName() != null ? req.fatherName().trim() : null);
        c.setDob(req.dob());
        c.setEmail(email);
        c.setPhone(req.phone().trim());
        c.setAddress(req.address().trim());
        c.setAadhaarNo(req.aadhaarNo().trim());
        c.setPanNo(pan);
        c.setNomineeName(req.nomineeName() != null ? req.nomineeName().trim() : null);
        c.setNomineeRelation(req.nomineeRelation() != null ? req.nomineeRelation().trim() : null);
    }

    private void validateDob(LocalDate dob) {
        if (dob.isAfter(LocalDate.now())) {
            throw new BadRequestException("Date of birth cannot be in the future.");
        }
        if (Period.between(dob, LocalDate.now()).getYears() < 18) {
            throw new BadRequestException("Customer must be at least 18 years old.");
        }
    }
}
