package com.profitpulse;

import java.time.LocalDate;

// INHERITANCE: Expense IS-A Transaction.
// An expense (rent, electricity...) reduces profit, so its impact is negative.
public class Expense extends Transaction {

    private String category;
    private double amount;
    private String description;

    public Expense() { }

    public Expense(String category, double amount, String description, LocalDate date) {
        this.category = category;
        this.amount = amount;
        this.description = description;
        setDate(date);
    }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public void setAmount(double amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    @Override
    public double getAmount() { return amount; }

    @Override
    public double getProfitImpact() { return -amount; }   // minus, because it costs money

    @Override
    public String getType() { return "EXPENSE"; }

    @Override
    public String getTitle() { return category; }
}