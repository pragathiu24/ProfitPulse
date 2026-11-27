package com.profitpulse;

import java.time.LocalDate;

// ABSTRACTION: a general money entry in the shop.
// We never create a plain Transaction, only a Sale or an Expense.
public abstract class Transaction {

    // ENCAPSULATION: fields are private, accessed only through getters/setters
    private int id;
    private LocalDate date;

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    // Every child class must write its own version of these
    public abstract double getAmount();        // money value of the entry
    public abstract double getProfitImpact();  // how much it changes profit
    public abstract String getType();          // "SALE" or "EXPENSE"
    public abstract String getTitle();         // name to show in the table
}