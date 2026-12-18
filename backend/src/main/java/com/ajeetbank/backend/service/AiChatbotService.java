package com.ajeetbank.backend.service;

import com.ajeetbank.backend.dto.ChatbotDtos.*;
import com.ajeetbank.backend.entity.*;
import com.ajeetbank.backend.enums.*;
import com.ajeetbank.backend.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiChatbotService {

    private static final DateTimeFormatter TX_FMT = DateTimeFormatter.ofPattern("dd MMM, hh:mm a");

    @Value("${app.ai.gemini-api-key:}")
    private String geminiApiKey;

    @Value("${app.ai.gemini-model:gemini-2.0-flash}")
    private String geminiModel;

    @Value("${app.ai.openai-api-key:}")
    private String openaiApiKey;

    @Value("${app.ai.openai-model:gpt-4o-mini}")
    private String openaiModel;

    private final ChatMessageRepository chatMessageRepository;
    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;
    private final BeneficiaryRepository beneficiaryRepository;
    private final LoanRepository loanRepository;
    private final FixedDepositRepository fdRepository;
    private final RecurringDepositRepository rdRepository;
    private final ScheduledPaymentRepository scheduledPaymentRepository;
    private final ServiceTicketRepository ticketRepository;
    private final DebitCardRepository debitCardRepository;
    private final CustomerRepository customerRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient = RestClient.create();

    public List<ChatHistoryItem> getHistory(String username) {
        return chatMessageRepository.findTop30ByUsernameOrderByTimestampAsc(username).stream()
                .map(m -> new ChatHistoryItem(m.getId(), m.getSender(), m.getMessage(), m.getIntent(), m.getTimestamp()))
                .toList();
    }

    @Transactional
    public void clearHistory(String username) {
        chatMessageRepository.deleteByUsername(username);
    }

    @Transactional
    public ChatResponse chat(String message, BankUser user) {
        saveMessage(user.getUsername(), "USER", message, "USER_QUERY");

        String liveContext = buildLiveBankingContext(user);
        String intent = detectIntent(message);
        String providerUsed = "AjeetBank-Assistant";
        String reply = null;

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            reply = callGemini(message, liveContext);
            if (reply != null) providerUsed = "Google Gemini";
        } else if (openaiApiKey != null && !openaiApiKey.isBlank()) {
            reply = callOpenAi(message, liveContext);
            if (reply != null) providerUsed = "OpenAI";
        }

        if (reply == null || reply.isBlank()) {
            reply = generateSmartLocalReply(message, intent, user);
        }

        String actionHint = actionHintFor(intent, user.getRole() == Role.ADMIN);
        saveMessage(user.getUsername(), "BOT", reply, intent);
        return new ChatResponse(reply, intent, providerUsed, suggestedActionsFor(user), actionHint, LocalDateTime.now());
    }

    private void saveMessage(String username, String sender, String text, String intent) {
        ChatMessage msg = ChatMessage.builder()
                .username(username)
                .sender(sender)
                .message(text)
                .intent(intent)
                .build();
        chatMessageRepository.save(msg);
    }

    private String buildLiveBankingContext(BankUser user) {
        StringBuilder sb = new StringBuilder();
        sb.append("User: ").append(user.getFullName()).append(" (Role: ").append(user.getRole()).append(")\n");

        if (user.getRole() == Role.ADMIN) {
            sb.append("Bank Summary -> Total Customers: ").append(customerRepository.count())
              .append(", Pending KYC: ").append(customerRepository.countByKycStatus(KycStatus.PENDING))
              .append(", Active Accounts: ").append(accountRepository.countByStatus(AccountStatus.ACTIVE))
              .append(", Total Bank Balance: INR ").append(accountRepository.getTotalBankBalance())
              .append(", Pending Loans: ").append(loanRepository.countByStatus(LoanStatus.PENDING))
              .append(", Flagged Txns: ").append(transactionRepository.countByFlaggedTrue())
              .append(", Open Tickets: ").append(ticketRepository.countByStatus("OPEN")).append("\n");
        } else if (user.getCustomer() != null) {
            Integer cid = user.getCustomer().getCustomerId();
            sb.append("KYC Status: ").append(user.getCustomer().getKycStatus()).append("\n");
            List<Account> accounts = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
            for (Account a : accounts) {
                sb.append("Account ").append(a.getAccountNo()).append(" [").append(a.getAccountType())
                  .append(", ").append(a.getStatus()).append(", IFSC ").append(a.getIfscCode())
                  .append(", UPI ").append(a.getUpiId())
                  .append(", Daily Limit: INR ").append(a.getDailyTransferLimit())
                  .append("] Balance: INR ").append(a.getBalance()).append("\n");
            }
        }
        return sb.toString();
    }

    private String detectIntent(String raw) {
        String q = raw.toLowerCase().trim();

        if (q.contains("limit") || q.contains("per day") || q.contains("in a day") || q.contains("daily")
                || q.matches(".*how much.*(transfer|send|withdraw).*")
                || q.matches(".*kitn[ae].*(transfer|bhej|nikal).*")) {
            return "TRANSFER_LIMIT";
        }
        if (q.contains("spend") || q.contains("expense") || q.contains("category") || q.contains("insight") || q.contains("kharch")) {
            return "SPENDING_INSIGHTS";
        }
        if (q.contains("upi") || q.contains("qr")) {
            return "UPI_INFO";
        }
        if (q.contains("rd") || q.contains("recurring")) {
            return "RD_INFO";
        }
        if (q.contains("auto pay") || q.contains("autopay") || q.contains("scheduled") || q.contains("standing")) {
            return "SCHEDULED_PAYMENTS";
        }
        if (q.contains("cheque") || q.contains("ticket") || q.contains("support") || q.contains("dispute") || q.contains("complaint")) {
            return "SUPPORT_INFO";
        }
        if ((q.contains("fd") || q.contains("fixed deposit")) && (q.contains("calculat") || q.contains("maturity") || q.matches(".*\\d+.*"))) {
            return "FD_CALCULATOR";
        }
        if (q.contains("emi") || (q.contains("calculat") && !q.contains("fd"))) {
            return "EMI_CALCULATOR";
        }
        if (q.contains("interest rate") || q.contains("rate of interest") || q.contains("rates") || q.contains("byaj")) {
            return "INTEREST_RATES";
        }
        if (q.contains("beneficiar") || q.contains("payee") || q.contains("recipient")) {
            return "BENEFICIARY_INFO";
        }
        if (q.contains("ifsc") || q.contains("branch") || q.contains("account no") || q.contains("account number")
                || q.contains("nominee") || q.contains("profile") || q.contains("details")) {
            return "ACCOUNT_DETAILS";
        }
        if (q.contains("balance") || q.contains("paisa") || q.contains("kitna") || q.contains("my account")) {
            return "BALANCE_INQUIRY";
        }
        if (q.contains("transaction") || q.contains("history") || q.contains("statement")
                || q.contains("last") || q.contains("recent") || q.contains("pdf") || q.contains("csv")) {
            return "TRANSACTION_HISTORY";
        }
        if (q.contains("loan") || q.contains("karz") || q.contains("borrow")) {
            return "LOAN_INFO";
        }
        if (q.contains("fd") || q.contains("fixed deposit")) {
            return "FD_AND_RATES";
        }
        if (q.contains("card") || q.contains("debit") || q.contains("atm") || q.contains("visa") || q.contains("rupay")) {
            return "CARD_STATUS";
        }
        if (q.contains("deposit") || q.contains("withdraw") || q.contains("cash") || q.contains("jama") || q.contains("nikal")) {
            return "DEPOSIT_WITHDRAW_GUIDE";
        }
        if (q.contains("transfer") || q.contains("send") || q.contains("bhej") || q.contains("pay")) {
            return "TRANSFER_GUIDE";
        }
        if (q.contains("kyc") || q.contains("pin") || q.contains("security") || q.contains("password") || q.contains("otp")) {
            return "SECURITY_AND_KYC";
        }
        if (q.contains("summary") || q.contains("dashboard") || q.contains("pending") || q.contains("flag") || q.contains("fraud")) {
            return "ADMIN_OVERVIEW";
        }
        if (q.matches("^(hi|hello|hey|namaste|hii|good morning|good afternoon|good evening|thanks|thank you).*")) {
            return "GREETING";
        }
        return "GENERAL_HELP";
    }

    private String generateSmartLocalReply(String rawMessage, String intent, BankUser user) {
        if ("EMI_CALCULATOR".equals(intent)) return handleEmiCalculation(rawMessage);
        if ("FD_CALCULATOR".equals(intent)) return handleFdCalculation(rawMessage, user);
        if ("INTEREST_RATES".equals(intent)) {
            return "**Ajeet Bank Current Interest Rates:**\n\n" +
                   "• **Savings Account:** 4.00% p.a. | **Salary:** 4.50% p.a.\n" +
                   "• **Fixed Deposits (FD):** 6.00% (3–11m) | 6.75% (12–23m) | 7.25% (24m+)\n" +
                   "• **Recurring Deposits (RD):** 6.50%–7.10% p.a.\n" +
                   "• **Loans:** Home 8.50% | Education 9.00% | Vehicle 9.75% | Personal 11.50% p.a.";
        }

        if (user.getRole() == Role.ADMIN) {
            return handleAdminIntent(intent, user);
        }

        Customer customer = user.getCustomer();
        if (customer == null) {
            return "Hello **" + user.getFullName() + "**! Ask me about bank analytics, loan approvals, or EMI calculations.";
        }
        Integer cid = customer.getCustomerId();

        return switch (intent) {
            case "TRANSFER_LIMIT" -> handleTransferLimit(cid);
            case "SPENDING_INSIGHTS" -> handleSpendingInsights(cid);
            case "UPI_INFO" -> handleUpiInfo(cid);
            case "RD_INFO" -> handleRdInfo(cid);
            case "SCHEDULED_PAYMENTS" -> handleScheduledInfo(cid);
            case "SUPPORT_INFO" -> handleSupportInfo(cid);
            case "ACCOUNT_DETAILS" -> handleAccountDetails(customer, cid);
            case "BENEFICIARY_INFO" -> handleBeneficiaries(cid);
            case "BALANCE_INQUIRY" -> handleBalanceInquiry(customer, cid);
            case "TRANSACTION_HISTORY" -> handleTransactionHistory(rawMessage, cid);
            case "LOAN_INFO" -> handleLoanInfo(cid);
            case "FD_AND_RATES" -> handleFdInfo(cid);
            case "CARD_STATUS" -> handleCardStatus(cid);
            case "DEPOSIT_WITHDRAW_GUIDE" ->
                    "To **Deposit** or **Withdraw** money:\n1. Open **Deposit / Withdraw** from the sidebar.\n2. Pick your account & enter amount.\n3. Confirm withdrawals with your **4-digit Account PIN** and download your official receipt.";
            case "TRANSFER_GUIDE" ->
                    "You can transfer via **Account Transfer**, **UPI / QR Pay**, or **Auto-Pay** under **Transfer, UPI & Auto-Pay**.\nNote: Transfers of ₹25,000+ use 6-digit OTP + PIN security.";
            case "SECURITY_AND_KYC" ->
                    "Your KYC status is **" + customer.getKycStatus() + "**.\n• 3 wrong PIN attempts temporarily lock your PIN for 15 minutes.\n• Transfers ≥ ₹25,000 require OTP verification.\n• You can complete Instant e-KYC or check your **Login History** under **Profile & Security**.";
            case "GREETING" ->
                    "Namaste **" + customer.getName() + "**! Ask me about your **balance**, **spending insights**, **UPI ID**, **daily transfer limit**, **loans**, **FD/RD**, or **cheque book requests**.";
            default ->
                    "Here is what I can check live for you, **" + customer.getName() + "**:\n" +
                    "• **\"Spending insights\"** or **\"Check my balance\"**\n" +
                    "• **\"How much money can I transfer in a day?\"**\n" +
                    "• **\"My UPI ID\"** or **\"Last 5 transactions\"**\n" +
                    "• **\"My loan status\"**, **\"My RD / FD status\"**, or **\"Support tickets\"**\n" +
                    "• **\"Calculate EMI for 500000 24 9.5\"**";
        };
    }

    private String handleSpendingInsights(Integer cid) {
        List<BankTransaction> txs = transactionRepository.findByAccountCustomerCustomerIdOrderByTransactionTimeDesc(cid);
        if (txs.isEmpty()) {
            return "You don't have enough transactions yet for spending insights.";
        }
        BigDecimal credits = BigDecimal.ZERO;
        BigDecimal debits = BigDecimal.ZERO;
        Map<String, BigDecimal> categoryTotals = new LinkedHashMap<>();
        for (BankTransaction t : txs) {
            if (List.of(TransactionType.DEPOSIT, TransactionType.TRANSFER_IN, TransactionType.INTEREST_CREDIT,
                    TransactionType.LOAN_DISBURSEMENT, TransactionType.FD_MATURITY, TransactionType.RD_MATURITY).contains(t.getTransactionType())) {
                credits = credits.add(t.getAmount());
            } else {
                debits = debits.add(t.getAmount());
                String cat = t.getCategory() != null ? t.getCategory() : "GENERAL";
                categoryTotals.merge(cat, t.getAmount(), BigDecimal::add);
            }
        }
        StringBuilder sb = new StringBuilder("**Your Cashflow & Spending Insights:**\n\n");
        sb.append("• Total Credits: **₹").append(credits).append("**\n");
        sb.append("• Total Outflows: **₹").append(debits).append("**\n\n**Top Outflow Categories:**\n");
        categoryTotals.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(5)
                .forEach(e -> sb.append("• ").append(e.getKey()).append(": **₹").append(e.getValue()).append("**\n"));
        return sb.toString();
    }

    private String handleUpiInfo(Integer cid) {
        List<Account> accounts = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (accounts.isEmpty()) return "No accounts found for UPI.";
        StringBuilder sb = new StringBuilder("**Your Ajeet Bank UPI IDs:**\n\n");
        for (Account a : accounts) {
            sb.append("• A/C ").append(a.getAccountNo()).append(" (").append(a.getAccountType()).append("): **")
              .append(a.getUpiId()).append("**\n");
        }
        sb.append("\nYou can view your scannable QR code & send instant UPI payments in **Transfer, UPI & Auto-Pay**!");
        return sb.toString();
    }

    private String handleRdInfo(Integer cid) {
        List<RecurringDeposit> rds = rdRepository.findByCustomerCustomerIdOrderByIdDesc(cid);
        if (rds.isEmpty()) {
            return "You have no active Recurring Deposits (RD). Start a monthly RD from ₹500/month in **Investments (FD & RD)**!";
        }
        StringBuilder sb = new StringBuilder("**Your Recurring Deposits (RD):**\n\n");
        for (RecurringDeposit rd : rds) {
            sb.append("• **").append(rd.getRdNumber()).append("** (").append(rd.getStatus()).append("): ₹")
              .append(rd.getMonthlyInstallment()).append("/mo • Paid ").append(rd.getPaidInstallments())
              .append("/").append(rd.getTenureMonths()).append(" • Maturity **₹").append(rd.getMaturityAmount()).append("**\n");
        }
        return sb.toString();
    }

    private String handleScheduledInfo(Integer cid) {
        List<ScheduledPayment> list = scheduledPaymentRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (list.isEmpty()) {
            return "You have no active Standing Instructions / Auto-Pay rules yet. Set them up in **Transfer, UPI & Auto-Pay**!";
        }
        StringBuilder sb = new StringBuilder("**Your Scheduled Auto-Payments:**\n\n");
        for (ScheduledPayment sp : list) {
            sb.append("• **").append(sp.getBeneficiaryName()).append("** — ₹").append(sp.getAmount())
              .append(" (").append(sp.getFrequency()).append(", Next: ").append(sp.getNextExecutionDate())
              .append(", ").append(sp.isActive() ? "ACTIVE" : "PAUSED").append(")\n");
        }
        return sb.toString();
    }

    private String handleSupportInfo(Integer cid) {
        List<ServiceTicket> tickets = ticketRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (tickets.isEmpty()) {
            return "Need a cheque book, address change, or transaction dispute? Raise a request in **Support & Requests**!";
        }
        StringBuilder sb = new StringBuilder("**Your Service Requests & Tickets:**\n\n");
        tickets.stream().limit(5).forEach(t -> sb.append("• **").append(t.getTicketNumber()).append("** [")
                .append(t.getTicketType()).append(" • ").append(t.getStatus()).append("]: ")
                .append(t.getSubject()).append("\n"));
        return sb.toString();
    }

    private String handleTransferLimit(Integer cid) {
        List<Account> accounts = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (accounts.isEmpty()) {
            return "Standard limits: Savings/Salary **₹1,00,000/day**, Current **₹5,00,000/day**, Debit Card **₹50,000/day**.";
        }
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        StringBuilder sb = new StringBuilder("**Your Daily Transfer & Withdrawal Limits (Live):**\n\n");
        for (Account a : accounts) {
            BigDecimal usedToday = transactionRepository.sumAmountSince(
                    a.getAccountNo(), List.of(TransactionType.TRANSFER_OUT, TransactionType.WITHDRAW), startOfDay
            );
            BigDecimal remaining = a.getDailyTransferLimit().subtract(usedToday).max(BigDecimal.ZERO);
            sb.append("• **A/C ").append(a.getAccountNo()).append("** (").append(a.getAccountType()).append("):\n")
              .append("  Limit: **₹").append(a.getDailyTransferLimit()).append("** | Used Today: ₹")
              .append(usedToday).append(" | Remaining: **₹").append(remaining).append("**\n");
        }
        return sb.toString();
    }

    private String handleAccountDetails(Customer customer, Integer cid) {
        List<Account> accounts = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        StringBuilder sb = new StringBuilder("**Account & Profile Details for " + customer.getName() + ":**\n" +
                "Customer ID: **#" + customer.getCustomerId() + "** | KYC: **" + customer.getKycStatus() + "**\n\n");
        for (Account a : accounts) {
            sb.append("• **A/C ").append(a.getAccountNo()).append("** (").append(a.getAccountType()).append(" • ").append(a.getStatus()).append(")\n")
              .append("  Branch: ").append(a.getBranchName()).append(" | IFSC: **").append(a.getIfscCode())
              .append("** | UPI: `").append(a.getUpiId()).append("`\n");
        }
        return sb.toString();
    }

    private String handleBeneficiaries(Integer cid) {
        List<Beneficiary> bens = beneficiaryRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (bens.isEmpty()) return "No beneficiaries saved yet. Add payees under **Transfer, UPI & Auto-Pay**.";
        StringBuilder sb = new StringBuilder("**Your Saved Beneficiaries:**\n\n");
        for (Beneficiary b : bens) {
            sb.append("• **").append(b.getBeneficiaryName()).append("** — A/C `").append(b.getAccountNo())
              .append("` | IFSC ").append(b.getIfscCode()).append("\n");
        }
        return sb.toString();
    }

    private String handleBalanceInquiry(Customer customer, Integer cid) {
        List<Account> accounts = accountRepository.findByCustomerCustomerIdOrderByCreatedAtDesc(cid);
        if (accounts.isEmpty()) return "You currently have no bank accounts linked.";
        BigDecimal total = accounts.stream().map(Account::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        StringBuilder sb = new StringBuilder("Live account summary for **" + customer.getName() + "**:\n\n");
        for (Account a : accounts) {
            sb.append("• **A/C ").append(a.getAccountNo()).append("** (").append(a.getAccountType())
              .append("): **₹").append(a.getBalance()).append("**\n");
        }
        sb.append("\nTotal Combined Balance: **₹").append(total).append("**");
        return sb.toString();
    }

    private String handleTransactionHistory(String rawMessage, Integer cid) {
        List<BankTransaction> txs = transactionRepository.findByAccountCustomerCustomerIdOrderByTransactionTimeDesc(cid);
        if (txs.isEmpty()) return "No transactions found yet.";
        int limit = 5;
        Matcher m = Pattern.compile("\\b(\\d{1,2})\\b").matcher(rawMessage);
        if (m.find()) limit = Math.min(20, Math.max(1, Integer.parseInt(m.group(1))));
        StringBuilder sb = new StringBuilder("Your latest **" + Math.min(limit, txs.size()) + "** transaction(s):\n\n");
        txs.stream().limit(limit).forEach(t -> sb.append("• **").append(t.getTransactionType())
                .append("** — ₹").append(t.getAmount()).append(" (").append(t.getCategory()).append(") on ")
                .append(t.getTransactionTime().format(TX_FMT)).append("\n"));
        sb.append("\nExport **PDF** or **CSV** statements anytime from **Statements**.");
        return sb.toString();
    }

    private String handleLoanInfo(Integer cid) {
        List<Loan> loans = loanRepository.findByCustomerCustomerIdOrderByAppliedAtDesc(cid);
        if (loans.isEmpty()) {
            return "You have no active or pending loans. Rates start at **8.50% p.a.** in **Loans & EMI**.";
        }
        StringBuilder sb = new StringBuilder("**Your Loan Portfolio:**\n\n");
        for (Loan l : loans) {
            sb.append("• **").append(l.getLoanNumber()).append("** (").append(l.getLoanType())
              .append(" • ").append(l.getStatus()).append(") — EMI ₹").append(l.getEmiAmount())
              .append(", Remaining ₹").append(l.getRemainingBalance()).append("\n");
        }
        return sb.toString();
    }

    private String handleFdInfo(Integer cid) {
        List<FixedDeposit> fds = fdRepository.findByCustomerCustomerIdOrderByStartDateDesc(cid);
        if (fds.isEmpty()) return "No Fixed Deposits yet. Book one up to **7.25% p.a.** in **Investments (FD & RD)**!";
        StringBuilder sb = new StringBuilder("**Your Fixed Deposits:**\n\n");
        for (FixedDeposit fd : fds) {
            sb.append("• **").append(fd.getFdNumber()).append("** (").append(fd.getStatus())
              .append("): ₹").append(fd.getPrincipalAmount()).append(" → Maturity **₹")
              .append(fd.getMaturityAmount()).append("**\n");
        }
        return sb.toString();
    }

    private String handleCardStatus(Integer cid) {
        List<DebitCard> cards = debitCardRepository.findByAccountCustomerCustomerIdOrderByIssuedAtDesc(cid);
        if (cards.isEmpty()) return "No debit cards found. Issue a VISA or RuPay card in **Debit Cards**.";
        StringBuilder sb = new StringBuilder("**Your Virtual Debit Cards:**\n\n");
        for (DebitCard c : cards) {
            String last4 = c.getCardNumber().substring(c.getCardNumber().length() - 4);
            sb.append("• **").append(c.getCardNetwork()).append(" •••• ").append(last4)
              .append("** — **").append(c.getStatus()).append("**, Exp: ").append(c.getExpiryDate()).append("\n");
        }
        return sb.toString();
    }

    private String handleAdminIntent(String intent, BankUser user) {
        long customers = customerRepository.count();
        long pendingKyc = customerRepository.countByKycStatus(KycStatus.PENDING);
        long activeAccounts = accountRepository.countByStatus(AccountStatus.ACTIVE);
        BigDecimal totalBalance = accountRepository.getTotalBankBalance();
        long pendingLoans = loanRepository.countByStatus(LoanStatus.PENDING);
        long flaggedTxns = transactionRepository.countByFlaggedTrue();
        long openTickets = ticketRepository.countByStatus("OPEN");

        return switch (intent) {
            case "ADMIN_OVERVIEW", "BALANCE_INQUIRY", "ACCOUNT_DETAILS" ->
                    "**Live Bank Pulse:**\n\n" +
                    "• Total Customers: **" + customers + "** (Pending KYC: **" + pendingKyc + "**)\n" +
                    "• Active Accounts: **" + activeAccounts + "** | Total Liquidity: **₹" + totalBalance + "**\n" +
                    "• Pending Loans: **" + pendingLoans + "** | Flagged Fraud Alerts: **" + flaggedTxns + "**\n" +
                    "• Open Support Tickets: **" + openTickets + "**";
            case "TRANSFER_LIMIT" ->
                    "**Policy Daily Limits:** Savings/Salary ₹1,00,000 | Current ₹5,00,000 | Debit Card ₹50,000.";
            default ->
                    "Hello **" + user.getFullName() + "**! Ask me for **bank summary**, **fraud alerts**, **pending loans**, or **EMI calculations**.";
        };
    }

    private String handleEmiCalculation(String text) {
        List<Double> numbers = extractNumbers(text);
        double principal = numbers.size() >= 1 ? numbers.get(0) : 500000;
        int months = numbers.size() >= 2 ? (int) Math.max(1, Math.round(numbers.get(1))) : 24;
        double rate = numbers.size() >= 3 ? numbers.get(2) : 9.5;
        if (numbers.size() == 2 && numbers.get(1) < 25 && text.contains("%")) {
            rate = numbers.get(1);
            months = 24;
        }
        BigDecimal p = BigDecimal.valueOf(principal);
        BigDecimal emi = ProductService.calculateEmi(p, BigDecimal.valueOf(rate), months);
        BigDecimal totalPayable = emi.multiply(BigDecimal.valueOf(months));
        BigDecimal totalInterest = totalPayable.subtract(p);
        return String.format(
                "**EMI Calculation Result:**\n• Loan: **₹%.2f** for **%d months** @ **%.2f%% p.a.**\n• Monthly EMI: **₹%s**\n• Total Interest: **₹%s**\n• Total Payable: **₹%s**",
                principal, months, rate, emi.toPlainString(), totalInterest.toPlainString(), totalPayable.toPlainString()
        );
    }

    private String handleFdCalculation(String text, BankUser user) {
        List<Double> numbers = extractNumbers(text);
        if (numbers.isEmpty()) {
            return user.getCustomer() != null ? handleFdInfo(user.getCustomer().getCustomerId())
                    : "**Fixed Deposit Rates:** 6.00% (3–11m) | 6.75% (12–23m) | 7.25% (24m+)";
        }
        double principal = numbers.get(0);
        int months = numbers.size() >= 2 ? (int) Math.max(3, Math.round(numbers.get(1))) : 12;
        double rate = months >= 24 ? 7.25 : months >= 12 ? 6.75 : 6.00;
        double factor = Math.pow(1.0 + (rate / 400.0), 4.0 * (months / 12.0));
        BigDecimal maturity = BigDecimal.valueOf(principal * factor).setScale(2, RoundingMode.HALF_UP);
        BigDecimal interest = maturity.subtract(BigDecimal.valueOf(principal)).setScale(2, RoundingMode.HALF_UP);
        return String.format(
                "**Fixed Deposit Return Estimate:**\n• Principal: **₹%.2f** for **%d months** @ **%.2f%% p.a.**\n• Interest: **₹%s** | Maturity Value: **₹%s**",
                principal, months, rate, interest.toPlainString(), maturity.toPlainString()
        );
    }

    private String actionHintFor(String intent, boolean isAdmin) {
        if (isAdmin) {
            return switch (intent) {
                case "LOAN_INFO" -> "loans";
                case "SUPPORT_INFO" -> "tickets";
                default -> "overview";
            };
        }
        return switch (intent) {
            case "TRANSFER_LIMIT", "TRANSFER_GUIDE", "UPI_INFO", "BENEFICIARY_INFO", "SCHEDULED_PAYMENTS" -> "transfer";
            case "TRANSACTION_HISTORY", "SPENDING_INSIGHTS" -> "transactions";
            case "LOAN_INFO", "EMI_CALCULATOR" -> "loans";
            case "FD_AND_RATES", "FD_CALCULATOR", "RD_INFO" -> "fds";
            case "CARD_STATUS" -> "cards";
            case "SUPPORT_INFO" -> "support";
            case "SECURITY_AND_KYC", "ACCOUNT_DETAILS" -> "security";
            default -> null;
        };
    }

    private List<Double> extractNumbers(String text) {
        List<Double> numbers = new ArrayList<>();
        Matcher m = Pattern.compile("\\d+(?:\\.\\d+)?").matcher(text.replace(",", ""));
        while (m.find()) numbers.add(Double.parseDouble(m.group()));
        return numbers;
    }

    private List<String> suggestedActionsFor(BankUser user) {
        if (user.getRole() == Role.ADMIN) {
            return List.of("Show bank summary", "Pending loans status", "Daily transfer limits", "Latest transactions");
        }
        return List.of("Spending insights", "My UPI ID", "Daily transfer limit", "Last 5 transactions");
    }

    private String callGemini(String userMessage, String liveContext) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel + ":generateContent?key=" + geminiApiKey;
            String prompt = "You are Ajeet Bank AI Assistant. Answer concisely using ONLY verified live context:\n\n"
                    + liveContext + "\nUSER QUESTION:\n" + userMessage;
            Map<String, Object> body = Map.of("contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))));
            String response = restClient.post().uri(url).contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(String.class);
            JsonNode root = objectMapper.readTree(response);
            return root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText(null);
        } catch (Exception e) {
            log.warn("Gemini API fallback triggered: {}", e.getMessage());
            return null;
        }
    }

    private String callOpenAi(String userMessage, String liveContext) {
        try {
            Map<String, Object> body = Map.of(
                    "model", openaiModel,
                    "messages", List.of(
                            Map.of("role", "system", "content", "You are Ajeet Bank AI Assistant. Use live context:\n" + liveContext),
                            Map.of("role", "user", "content", userMessage)
                    )
            );
            String response = restClient.post().uri("https://api.openai.com/v1/chat/completions")
                    .header("Authorization", "Bearer " + openaiApiKey)
                    .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(String.class);
            JsonNode root = objectMapper.readTree(response);
            return root.path("choices").path(0).path("message").path("content").asText(null);
        } catch (Exception e) {
            log.warn("OpenAI API fallback triggered: {}", e.getMessage());
            return null;
        }
    }
}
