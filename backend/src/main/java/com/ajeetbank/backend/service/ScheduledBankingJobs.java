package com.ajeetbank.backend.service;

import com.ajeetbank.backend.entity.RecurringDeposit;
import com.ajeetbank.backend.entity.ScheduledPayment;
import com.ajeetbank.backend.enums.FdStatus;
import com.ajeetbank.backend.repository.RecurringDepositRepository;
import com.ajeetbank.backend.repository.ScheduledPaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ScheduledBankingJobs {

    private final ScheduledPaymentRepository scheduledPaymentRepository;
    private final RecurringDepositRepository rdRepository;
    private final TransactionService transactionService;
    private final ProductService productService;

    @Scheduled(cron = "0 0 2 * * *")
    public void runNightlyAutomations() {
        int executed = executeDueInstructions();
        log.info("Nightly banking automation executed {} instruction(s)", executed);
    }

    @Transactional
    public int executeDueInstructions() {
        int count = 0;
        LocalDate today = LocalDate.now();

        List<ScheduledPayment> duePayments = scheduledPaymentRepository.findByActiveTrueAndNextExecutionDateLessThanEqual(today);
        for (ScheduledPayment sp : duePayments) {
            try {
                transactionService.executeTransferInternal(
                        sp.getFromAccountNo(),
                        sp.getToAccountNo(),
                        sp.getAmount(),
                        null,
                        "Auto-Pay: " + (sp.getDescription() != null ? sp.getDescription() : sp.getBeneficiaryName()),
                        "AUTO_PAY",
                        null,
                        false
                );
                sp.setNextExecutionDate("WEEKLY".equalsIgnoreCase(sp.getFrequency())
                        ? sp.getNextExecutionDate().plusWeeks(1)
                        : sp.getNextExecutionDate().plusMonths(1));
                scheduledPaymentRepository.save(sp);
                count++;
            } catch (Exception ex) {
                log.warn("Auto-Pay {} skipped: {}", sp.getId(), ex.getMessage());
            }
        }

        List<RecurringDeposit> dueRds = rdRepository.findByStatusAndNextDebitDateLessThanEqual(FdStatus.ACTIVE, today);
        for (RecurringDeposit rd : dueRds) {
            try {
                productService.payRdInstallment(rd.getId(), null);
                count++;
            } catch (Exception ex) {
                log.warn("RD auto-debit {} skipped: {}", rd.getRdNumber(), ex.getMessage());
            }
        }
        return count;
    }
}
