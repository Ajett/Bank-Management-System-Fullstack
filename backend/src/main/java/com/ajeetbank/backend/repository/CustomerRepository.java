package com.ajeetbank.backend.repository;

import com.ajeetbank.backend.entity.Customer;
import com.ajeetbank.backend.enums.KycStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Integer> {
    Optional<Customer> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);
    boolean existsByAadhaarNo(String aadhaarNo);
    boolean existsByPanNo(String panNo);

    boolean existsByEmailAndCustomerIdNot(String email, Integer customerId);
    boolean existsByPhoneAndCustomerIdNot(String phone, Integer customerId);
    boolean existsByAadhaarNoAndCustomerIdNot(String aadhaarNo, Integer customerId);
    boolean existsByPanNoAndCustomerIdNot(String panNo, Integer customerId);

    long countByKycStatus(KycStatus kycStatus);

    @Query("SELECT c FROM Customer c WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(c.email) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR c.phone LIKE CONCAT('%', :q, '%') " +
           "OR c.panNo LIKE CONCAT('%', UPPER(:q), '%') " +
           "OR CAST(c.customerId AS string) = :q")
    List<Customer> searchCustomers(@Param("q") String query);
}
