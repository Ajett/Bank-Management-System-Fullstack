package com.ajeetbank.backend.service;

import com.ajeetbank.backend.entity.Account;
import com.ajeetbank.backend.entity.BankTransaction;
import com.ajeetbank.backend.entity.BankUser;
import com.ajeetbank.backend.enums.Role;
import com.ajeetbank.backend.exception.ResourceNotFoundException;
import com.ajeetbank.backend.exception.UnauthorizedActionException;
import com.ajeetbank.backend.repository.AccountRepository;
import com.ajeetbank.backend.repository.BankTransactionRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StatementPdfService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm");

    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;

    public byte[] generateAccountStatementPdf(Long accountNo, BankUser requester) {
        Account account = accountRepository.findById(accountNo)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNo));

        if (requester.getRole() != Role.ADMIN &&
                (requester.getCustomer() == null ||
                 !account.getCustomer().getCustomerId().equals(requester.getCustomer().getCustomerId()))) {
            throw new UnauthorizedActionException("Access denied for account statement.");
        }

        List<BankTransaction> transactions = transactionRepository.findByAccountAccountNoOrderByTransactionTimeDesc(accountNo);

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(15, 23, 42));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(71, 85, 105));
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);

            Paragraph title = new Paragraph("AJEET BANK - ACCOUNT STATEMENT", titleFont);
            title.setSpacingAfter(4);
            doc.add(title);

            Paragraph meta = new Paragraph(
                    "Customer: " + account.getCustomer().getName() +
                    "  |  Account No: " + account.getAccountNo() +
                    "  |  Type: " + account.getAccountType() +
                    "\nBranch: " + account.getBranchName() +
                    "  |  IFSC: " + account.getIfscCode() +
                    "  |  Current Balance: INR " + account.getBalance(),
                    subFont
            );
            meta.setSpacingAfter(14);
            doc.add(meta);

            PdfPTable table = new PdfPTable(new float[]{2.2f, 2.0f, 1.5f, 1.5f, 2.8f, 2.0f});
            table.setWidthPercentage(100);

            String[] headers = {"Reference", "Type", "Amount (INR)", "Balance After", "Description", "Date & Time"};
            for (String h : headers) {
                PdfPCell cell = new PdfPCell(new Phrase(h, headerFont));
                cell.setBackgroundColor(new Color(30, 58, 138));
                cell.setPadding(6);
                table.addCell(cell);
            }

            for (BankTransaction tx : transactions) {
                table.addCell(new Phrase(tx.getReferenceNo(), cellFont));
                table.addCell(new Phrase(tx.getTransactionType().name(), cellFont));
                table.addCell(new Phrase(tx.getAmount().toPlainString(), cellFont));
                table.addCell(new Phrase(tx.getBalanceAfter().toPlainString(), cellFont));
                table.addCell(new Phrase(tx.getDescription() != null ? tx.getDescription() : "-", cellFont));
                table.addCell(new Phrase(tx.getTransactionTime().format(FMT), cellFont));
            }

            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PDF statement", e);
        }
    }
}
