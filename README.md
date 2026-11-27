# ProfitPulse - Small Business Profit Analyzer

A web application that helps small shopkeepers understand their real profit.
The shopkeeper enters sales, purchase costs and expenses, and the app calculates
actual profit and monthly performance.

Built as a Java OOP mini project.

## Features

- Add sales (product, quantity, cost price, selling price, date)
- Add expenses (rent, electricity, salary, transport...)
- Dashboard with total sales, gross profit, expenses and net profit
- Monthly net profit bar chart and expenses-by-category pie chart
- Recent transactions table with delete option
- Reports page: month-wise summary, best-selling product, top expense category
- Print / Save as PDF
- Input validation with clear error messages
- Sample data loaded on first run

## Tech Stack

| Part | Technology |
|---|---|
| Backend | Java 17, Spring Boot (REST API) |
| Frontend | HTML, CSS, JavaScript |
| Charts | Chart.js |
| Build tool | Maven |

## OOP Concepts Used

| Concept | Where |
|---|---|
| Abstraction | `Transaction` (abstract class) |
| Inheritance | `Sale` and `Expense` extend `Transaction` |
| Polymorphism | `getProfitImpact()` overridden in `Sale` and `Expense`; `ProfitService` loops over a mixed `List<Transaction>` |
| Encapsulation | Private fields with getters/setters in all model classes |
| Interface | `Reportable`, implemented by `ProfitService` |
| Constructor overloading | Empty and full constructors in `Sale` and `Expense` |
| Exception handling | `InvalidInputException` thrown in `ProfitService`, handled in `ProfitController` |
| Collections | `ArrayList`, `HashMap`, `TreeMap`, `LinkedHashMap` |

## Project Structure

```
src/main/java/com/profitpulse/
  Transaction.java            abstract parent class
  Sale.java                   child class
  Expense.java                child class
  Reportable.java             interface
  InvalidInputException.java  custom exception
  MonthlyReport.java          monthly numbers holder
  ProfitService.java          business logic
  ProfitController.java       REST API
src/main/resources/static/
  index.html, style.css, app.js   frontend
```

## How to Run

Requirements: Java 17 or higher. Internet is needed for the charts.

```
git clone https://github.com/pragathiu24/ProfitPulse.git
cd ProfitPulse
.\mvnw spring-boot:run
```
(On Mac/Linux use `./mvnw spring-boot:run`.)

Open **http://localhost:8080** in your browser.

## API Endpoints

| Method | URL | Description |
|---|---|---|
| POST | `/api/sales` | Add a sale |
| POST | `/api/expenses` | Add an expense |
| GET | `/api/transactions` | All transactions, newest first |
| DELETE | `/api/transactions/{id}` | Delete a transaction |
| GET | `/api/summary` | Total sales, gross profit, expenses, net profit |
| GET | `/api/reports/monthly` | Month-wise report |
| GET | `/api/reports/top` | Best-selling product and top expense category |

## Note

Data is stored in memory, so it resets to the sample data when the server restarts.

## Author

Developed by Pragathi Umesh