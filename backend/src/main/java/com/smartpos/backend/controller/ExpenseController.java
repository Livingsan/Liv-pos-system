package com.smartpos.backend.controller;

import com.smartpos.backend.model.Expense;
import com.smartpos.backend.repository.ExpenseRepository;
import com.smartpos.backend.repository.SaleRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/accounting")
public class ExpenseController {
    private final ExpenseRepository expenseRepository;
    private final SaleRepository saleRepository;

    public ExpenseController(ExpenseRepository expenseRepository, SaleRepository saleRepository) {
        this.expenseRepository = expenseRepository;
        this.saleRepository = saleRepository;
    }

    @GetMapping("/expenses")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Expense> getExpenses() {
        return expenseRepository.findAll();
    }

    @PostMapping("/expenses")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<Expense> createExpense(@RequestBody Expense expense) {
        if (expense.getDate() == null) expense.setDate(LocalDate.now());
        return ResponseEntity.ok(expenseRepository.save(expense));
    }

    @DeleteMapping("/expenses/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteExpense(@PathVariable String id) {
        return expenseRepository.findById(id).map(e -> {
            expenseRepository.delete(e);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/profit-loss")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public Map<String, Object> getProfitAndLoss() {
        double totalSalesRevenue = saleRepository.findAll().stream()
                .mapToDouble(s -> s.getTotalAmount())
                .sum();

        double totalExpenses = expenseRepository.findAll().stream()
                .mapToDouble(e -> e.getAmount())
                .sum();

        double netProfit = totalSalesRevenue - totalExpenses;

        Map<String, Object> report = new HashMap<>();
        report.put("totalRevenue", totalSalesRevenue);
        report.put("totalExpenses", totalExpenses);
        report.put("netProfit", netProfit);
        return report;
    }
}
