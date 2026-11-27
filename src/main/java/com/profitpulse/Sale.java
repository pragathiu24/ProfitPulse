package com.profitpulse;

import java.time.LocalDate;

// INHERITANCE: Sale IS-A Transaction.
// A sale earns money: profit = quantity x (selling price - cost price)
public class Sale extends Transaction {

    private String productName;
    private int quantity;
    private double costPrice;      // price the shopkeeper paid per item
    private double sellingPrice;   // price the customer pays per item

    // Empty constructor: needed to read data sent from the web form
    public Sale() { }

    // Full constructor (CONSTRUCTOR OVERLOADING): handy for creating sample data
    public Sale(String productName, int quantity, double costPrice,
                double sellingPrice, LocalDate date) {
        this.productName = productName;
        this.quantity = quantity;
        this.costPrice = costPrice;
        this.sellingPrice = sellingPrice;
        setDate(date);
    }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public double getCostPrice() { return costPrice; }
    public void setCostPrice(double costPrice) { this.costPrice = costPrice; }

    public double getSellingPrice() { return sellingPrice; }
    public void setSellingPrice(double sellingPrice) { this.sellingPrice = sellingPrice; }

    // POLYMORPHISM: Sale's own version of the parent's abstract methods
    @Override
    public double getAmount() { return quantity * sellingPrice; }

    @Override
    public double getProfitImpact() { return quantity * (sellingPrice - costPrice); }

    @Override
    public String getType() { return "SALE"; }

    @Override
    public String getTitle() { return productName; }
}