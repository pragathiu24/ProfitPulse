package com.profitpulse;

// Holds one month's numbers for the Reports page and the bar chart.
public class MonthlyReport {
    private String month;        // e.g. "2026-11"
    private double sales;
    private double grossProfit;
    private double expenses;

    public MonthlyReport(String month) {
        this.month = month;
    }

    public void addSale(double amount, double profit) {
        sales += amount;
        grossProfit += profit;
    }

    public void addExpense(double amount) {
        expenses += amount;
    }

    public String getMonth() { return month; }
    public double getSales() { return sales; }
    public double getGrossProfit() { return grossProfit; }
    public double getExpenses() { return expenses; }

    // Net profit = profit from sales minus all expenses
    public double getNetProfit() { return grossProfit - expenses; }
}