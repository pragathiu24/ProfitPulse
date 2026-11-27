package com.profitpulse;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

// The "brain" of the app: stores data and does all calculations.
// Implements the Reportable interface.
@Service
public class ProfitService implements Reportable {

    // COLLECTIONS: lists that hold all sales and expenses in memory
    private final List<Sale> sales = new ArrayList<>();
    private final List<Expense> expenses = new ArrayList<>();
    private int nextId = 1;   // gives every entry a unique number

    public ProfitService() {
        addSampleData();      // so the dashboard is not empty on first run
    }

    // ---------- Add / delete ----------

    public Sale addSale(Sale sale) {
        // EXCEPTION HANDLING: reject wrong data
        if (sale.getProductName() == null || sale.getProductName().isBlank()) {
            throw new InvalidInputException("Product name cannot be empty");
        }
        if (sale.getQuantity() <= 0) {
            throw new InvalidInputException("Quantity must be greater than 0");
        }
        if (sale.getCostPrice() < 0 || sale.getSellingPrice() < 0) {
            throw new InvalidInputException("Prices cannot be negative");
        }
        if (sale.getDate() == null) {
            throw new InvalidInputException("Please select a date");
        }

        sale.setProductName(sale.getProductName().trim());
        sale.setId(nextId++);
        sales.add(sale);
        return sale;
    }

    public Expense addExpense(Expense expense) {
        if (expense.getCategory() == null || expense.getCategory().isBlank()) {
            throw new InvalidInputException("Category cannot be empty");
        }
        if (expense.getAmount() <= 0) {
            throw new InvalidInputException("Amount must be greater than 0");
        }
        if (expense.getDate() == null) {
            throw new InvalidInputException("Please select a date");
        }

        expense.setCategory(expense.getCategory().trim());
        expense.setId(nextId++);
        expenses.add(expense);
        return expense;
    }

    // Removes the entry with this id, whether it is a sale or an expense
    public void deleteTransaction(int id) {
        boolean removed = sales.removeIf(s -> s.getId() == id)
                       || expenses.removeIf(e -> e.getId() == id);
        if (!removed) {
            throw new InvalidInputException("Transaction not found");
        }
    }

    // ---------- Reading data ----------

    // POLYMORPHISM: one list holding both Sales and Expenses as "Transaction"
    public List<Transaction> getAllTransactions() {
        List<Transaction> all = new ArrayList<>();
        all.addAll(sales);
        all.addAll(expenses);
        all.sort((a, b) -> b.getDate().compareTo(a.getDate()));   // newest first
        return all;
    }

    @Override
    public Map<String, Object> getSummary() {
        double totalSales = 0;
        double grossProfit = 0;
        double totalExpenses = 0;

        for (Sale s : sales) {
            totalSales += s.getAmount();
            grossProfit += s.getProfitImpact();
        }
        for (Expense e : expenses) {
            totalExpenses += e.getAmount();
        }

        // POLYMORPHISM: t.getProfitImpact() automatically runs the Sale version
        // for sales (+profit) and the Expense version for expenses (-amount)
        double netProfit = 0;
        for (Transaction t : getAllTransactions()) {
            netProfit += t.getProfitImpact();
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalSales", totalSales);
        summary.put("grossProfit", grossProfit);
        summary.put("totalExpenses", totalExpenses);
        summary.put("netProfit", netProfit);
        return summary;
    }

    // Month-wise report
    public List<MonthlyReport> getMonthlyReport() {
        Map<String, MonthlyReport> months = new TreeMap<>();   // TreeMap keeps months in order

        for (Sale s : sales) {
            findOrCreate(months, s.getDate()).addSale(s.getAmount(), s.getProfitImpact());
        }
        for (Expense e : expenses) {
            findOrCreate(months, e.getDate()).addExpense(e.getAmount());
        }
        return new ArrayList<>(months.values());
    }

    // Best-selling product, biggest expense category, and totals per category
    public Map<String, Object> getTopStats() {
        // Total quantity sold per product
        Map<String, Integer> quantityByProduct = new HashMap<>();
        for (Sale s : sales) {
            int old = quantityByProduct.getOrDefault(s.getProductName(), 0);
            quantityByProduct.put(s.getProductName(), old + s.getQuantity());
        }

        // Total spent per expense category
        Map<String, Double> expenseByCategory = new HashMap<>();
        for (Expense e : expenses) {
            double old = expenseByCategory.getOrDefault(e.getCategory(), 0.0);
            expenseByCategory.put(e.getCategory(), old + e.getAmount());
        }

        // Find the product with the highest quantity
        String bestProduct = "-";
        int bestQuantity = 0;
        for (String name : quantityByProduct.keySet()) {
            if (quantityByProduct.get(name) > bestQuantity) {
                bestQuantity = quantityByProduct.get(name);
                bestProduct = name;
            }
        }

        // Find the category with the highest spending
        String topCategory = "-";
        double topTotal = 0;
        for (String category : expenseByCategory.keySet()) {
            if (expenseByCategory.get(category) > topTotal) {
                topTotal = expenseByCategory.get(category);
                topCategory = category;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("bestProduct", bestProduct);
        result.put("bestProductQuantity", bestQuantity);
        result.put("topExpenseCategory", topCategory);
        result.put("topExpenseTotal", topTotal);
        result.put("expenseByCategory", expenseByCategory);   // used for the pie chart
        return result;
    }

    // ---------- Helpers ----------

    // Returns the report for the month of this date, creating it if needed
    private MonthlyReport findOrCreate(Map<String, MonthlyReport> months, LocalDate date) {
        String key = YearMonth.from(date).toString();   // e.g. "2026-11"
        MonthlyReport report = months.get(key);
        if (report == null) {
            report = new MonthlyReport(key);
            months.put(key, report);
        }
        return report;
    }

    private void addSampleData() {
        // September 2026
        addSale(new Sale("Rice (1kg)", 300, 48, 60, LocalDate.of(2026, 9, 5)));
        addSale(new Sale("Sugar (1kg)", 150, 38, 46, LocalDate.of(2026, 9, 12)));
        addSale(new Sale("Cooking Oil (1L)", 80, 110, 135, LocalDate.of(2026, 9, 20)));
        addSale(new Sale("Biscuits", 400, 8, 10, LocalDate.of(2026, 9, 28)));
        // October 2026
        addSale(new Sale("Rice (1kg)", 350, 48, 60, LocalDate.of(2026, 10, 4)));
        addSale(new Sale("Milk Packet", 500, 22, 26, LocalDate.of(2026, 10, 10)));
        addSale(new Sale("Sugar (1kg)", 180, 38, 46, LocalDate.of(2026, 10, 17)));
        addSale(new Sale("Cooking Oil (1L)", 90, 110, 135, LocalDate.of(2026, 10, 24)));
        addSale(new Sale("Tea Powder", 40, 190, 230, LocalDate.of(2026, 10, 29)));
        // November 2026
        addSale(new Sale("Rice (1kg)", 380, 48, 60, LocalDate.of(2026, 11, 3)));
        addSale(new Sale("Milk Packet", 550, 22, 26, LocalDate.of(2026, 11, 12)));
        addSale(new Sale("Biscuits", 450, 8, 10, LocalDate.of(2026, 11, 20)));

        addExpense(new Expense("Rent", 3000, "Shop rent", LocalDate.of(2026, 9, 1)));
        addExpense(new Expense("Electricity", 800, "Electricity bill", LocalDate.of(2026, 9, 15)));
        addExpense(new Expense("Salary", 3000, "Helper salary", LocalDate.of(2026, 9, 30)));
        addExpense(new Expense("Rent", 3000, "Shop rent", LocalDate.of(2026, 10, 1)));
        addExpense(new Expense("Electricity", 900, "Electricity bill", LocalDate.of(2026, 10, 15)));
        addExpense(new Expense("Transport", 500, "Goods delivery", LocalDate.of(2026, 10, 20)));
        addExpense(new Expense("Salary", 3000, "Helper salary", LocalDate.of(2026, 10, 31)));
        addExpense(new Expense("Rent", 3000, "Shop rent", LocalDate.of(2026, 11, 1)));
        addExpense(new Expense("Electricity", 850, "Electricity bill", LocalDate.of(2026, 11, 15)));
        addExpense(new Expense("Packaging", 600, "Bags and covers", LocalDate.of(2026, 11, 22)));
    }
}