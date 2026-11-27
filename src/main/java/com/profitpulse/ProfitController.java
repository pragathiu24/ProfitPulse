package com.profitpulse;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Connects web addresses (URLs) to the methods in ProfitService.
// The frontend page will call these using fetch().
@RestController
@RequestMapping("/api")
public class ProfitController {

    private final ProfitService service;

    public ProfitController(ProfitService service) {
        this.service = service;
    }

    @PostMapping("/sales")
    public Sale addSale(@RequestBody Sale sale) {
        return service.addSale(sale);
    }

    @PostMapping("/expenses")
    public Expense addExpense(@RequestBody Expense expense) {
        return service.addExpense(expense);
    }

    @GetMapping("/transactions")
    public List<Transaction> transactions() {
        return service.getAllTransactions();
    }

    @DeleteMapping("/transactions/{id}")
    public Map<String, String> delete(@PathVariable int id) {
        service.deleteTransaction(id);
        return Map.of("message", "Deleted");
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return service.getSummary();
    }

    @GetMapping("/reports/monthly")
    public List<MonthlyReport> monthly() {
        return service.getMonthlyReport();
    }

    @GetMapping("/reports/top")
    public Map<String, Object> top() {
        return service.getTopStats();
    }

    // When InvalidInputException is thrown anywhere, send a clean error message
    @ExceptionHandler(InvalidInputException.class)
    public ResponseEntity<Map<String, String>> handleInvalid(InvalidInputException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }
}