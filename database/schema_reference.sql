-- Reference SQL Schema for Ajeet Bank Fullstack (Auto-managed by Hibernate in ajeet_bank)
-- Ensure database exists:
CREATE DATABASE IF NOT EXISTS ajeet_bank;
USE ajeet_bank;

-- Hibernate (spring.jpa.hibernate.ddl-auto=update) automatically creates and updates these 15 tables:
--  1. customers           (customer_id, name, father_name, dob, email, phone, address, aadhaar_no, pan_no, nominee_name, nominee_relation, kyc_status, created_at)
--  2. bank_users          (id, username, password_hash, full_name, role, enabled, customer_id, created_at)
--  3. accounts            (account_no, customer_id, account_type, branch_name, ifsc_code, upi_id, balance, pin_hash, status, interest_rate, daily_transfer_limit, failed_pin_attempts, pin_locked_until, created_at)
--  4. transactions        (transaction_id, reference_no, account_no, counterparty_account_no, transaction_type, amount, balance_after, description, category, flagged, flag_reason, status, transaction_time)
--  5. beneficiaries       (id, customer_id, beneficiary_name, account_no, ifsc_code, bank_name, nickname, created_at)
--  6. loans               (id, loan_number, customer_id, linked_account_no, loan_type, principal_amount, interest_rate, tenure_months, emi_amount, remaining_balance, paid_emis, status, purpose, applied_at, approved_at)
--  7. fixed_deposits      (id, fd_number, customer_id, source_account_no, principal_amount, interest_rate, tenure_months, maturity_amount, start_date, maturity_date, status)
--  8. recurring_deposits  (id, rd_number, customer_id, source_account_no, monthly_installment, interest_rate, tenure_months, paid_installments, total_deposited, maturity_amount, next_debit_date, maturity_date, status)
--  9. scheduled_payments  (id, customer_id, from_account_no, to_account_no, beneficiary_name, amount, frequency, next_execution_date, description, active, created_at)
-- 10. debit_cards         (id, card_number, account_no, holder_name, expiry_date, cvv, card_network, daily_limit, status, issued_at)
-- 11. notifications       (id, username, title, message, type, is_read, created_at)
-- 12. service_tickets     (id, ticket_number, customer_id, ticket_type, subject, description, status, admin_remarks, created_at, resolved_at)
-- 13. login_activities    (id, username, role, ip_address, status, login_time)
-- 14. audit_logs          (id, actor_username, actor_role, action, entity_type, entity_id, details, timestamp)
-- 15. chat_messages       (id, username, sender, message, intent, timestamp)
