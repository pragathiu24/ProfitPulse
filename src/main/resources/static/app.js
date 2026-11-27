// ProfitPulse frontend.
// It talks to the Java backend using fetch() and shows the results on the page.

const API = '/api';
let barChart = null;   // we keep the charts here so we can redraw them
let pieChart = null;

// ---------- Small helper functions ----------

// 144930 -> "₹1,44,930"
function money(value) {
  return '\u20B9' + Number(value).toLocaleString('en-IN');
}

// Makes text safe to show inside HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Today's date as yyyy-MM-dd
function today() {
  return new Date().toLocaleDateString('en-CA');
}

function setDates() {
  document.getElementById('saleDate').value = today();
  document.getElementById('expenseDate').value = today();
}

// Shows a green (success) or red (error) message for 3.5 seconds
function showMessage(text, isError) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.className = 'message ' + (isError ? 'error' : 'success');
  setTimeout(() => { box.className = 'message hidden'; }, 3500);
}

// Asks the backend for data (GET request)
async function getJson(url) {
  const response = await fetch(API + url);
  if (!response.ok) {
    throw new Error('Could not load ' + url);
  }
  return response.json();
}

// ---------- Switching between pages (tabs) ----------

document.querySelectorAll('.tab').forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.page));
});

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById(name).classList.add('active');
  document.querySelector('[data-page="' + name + '"]').classList.add('active');

  // Reload fresh data whenever these pages open
  if (name === 'dashboard') loadDashboard();
  if (name === 'reports') loadReports();
}

// ---------- Dashboard ----------

async function loadDashboard() {
  try {
    const summary = await getJson('/summary');
    document.getElementById('totalSales').textContent = money(summary.totalSales);
    document.getElementById('grossProfit').textContent = money(summary.grossProfit);
    document.getElementById('totalExpenses').textContent = money(summary.totalExpenses);

    // Net profit is green if positive, red if negative
    const net = document.getElementById('netProfit');
    net.textContent = money(summary.netProfit);
    net.className = summary.netProfit >= 0 ? 'profit' : 'loss';

    drawBarChart(await getJson('/reports/monthly'));
    drawPieChart((await getJson('/reports/top')).expenseByCategory);
    showTransactions(await getJson('/transactions'));
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

function drawBarChart(monthly) {
  const labels = monthly.map(m => m.month);
  const values = monthly.map(m => m.netProfit);
  const colors = values.map(v => (v >= 0 ? '#16a34a' : '#dc2626'));

  if (barChart) barChart.destroy();   // remove the old chart before drawing a new one
  barChart = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{ label: 'Net Profit (\u20B9)', data: values, backgroundColor: colors }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function drawPieChart(expenseByCategory) {
  const labels = Object.keys(expenseByCategory);
  const values = Object.values(expenseByCategory);

  if (pieChart) pieChart.destroy();
  pieChart = new Chart(document.getElementById('pieChart'), {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#14b8a6']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// Shows the 10 newest transactions in the table
function showTransactions(list) {
  const body = document.getElementById('transactionBody');
  if (list.length === 0) {
    body.innerHTML = '<tr><td colspan="5">No transactions yet</td></tr>';
    return;
  }

  let rows = '';
  for (const t of list.slice(0, 10)) {
    const typeClass = t.type === 'SALE' ? 'type-sale' : 'type-expense';
    rows += '<tr>' +
      '<td>' + t.date + '</td>' +
      '<td class="' + typeClass + '">' + t.type + '</td>' +
      '<td>' + escapeHtml(t.title) + '</td>' +
      '<td>' + money(t.amount) + '</td>' +
      '<td><button class="btn-delete" onclick="deleteTransaction(' + t.id + ')">Delete</button></td>' +
      '</tr>';
  }
  body.innerHTML = rows;
}

async function deleteTransaction(id) {
  if (!confirm('Delete this entry?')) return;
  try {
    await fetch(API + '/transactions/' + id, { method: 'DELETE' });
    showMessage('Entry deleted', false);
    loadDashboard();
  } catch (error) {
    showMessage('Cannot reach the server', true);
  }
}

// ---------- Add Sale / Add Expense forms ----------

// Sends new data to the backend (POST request)
async function postData(url, data, form, successText) {
  try {
    const response = await fetch(API + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await response.json();

    if (!response.ok) {
      // The backend sends {"message": "..."} when the input is wrong
      showMessage(result.message || 'Something went wrong', true);
      return;
    }
    showMessage(successText, false);
    form.reset();
    setDates();
  } catch (error) {
    showMessage('Cannot reach the server', true);
  }
}

document.getElementById('saleForm').addEventListener('submit', (event) => {
  event.preventDefault();   // stop the page from reloading
  const sale = {
    productName: document.getElementById('productName').value,
    quantity: Number(document.getElementById('quantity').value),
    costPrice: Number(document.getElementById('costPrice').value),
    sellingPrice: Number(document.getElementById('sellingPrice').value),
    date: document.getElementById('saleDate').value
  };
  postData('/sales', sale, event.target, 'Sale added successfully!');
});

document.getElementById('expenseForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const expense = {
    category: document.getElementById('category').value,
    amount: Number(document.getElementById('amount').value),
    description: document.getElementById('description').value,
    date: document.getElementById('expenseDate').value
  };
  postData('/expenses', expense, event.target, 'Expense added successfully!');
});

// ---------- Reports page ----------

async function loadReports() {
  try {
    const monthly = await getJson('/reports/monthly');
    const top = await getJson('/reports/top');

    let rows = '';
    for (const m of monthly) {
      const cls = m.netProfit >= 0 ? 'profit' : 'loss';
      rows += '<tr>' +
        '<td>' + m.month + '</td>' +
        '<td>' + money(m.sales) + '</td>' +
        '<td>' + money(m.grossProfit) + '</td>' +
        '<td>' + money(m.expenses) + '</td>' +
        '<td class="' + cls + '">' + money(m.netProfit) + '</td>' +
        '</tr>';
    }
    document.getElementById('monthlyBody').innerHTML = rows;

    document.getElementById('bestProduct').textContent = top.bestProduct;
    document.getElementById('bestQty').textContent = top.bestProductQuantity + ' units sold';
    document.getElementById('topCategory').textContent = top.topExpenseCategory;
    document.getElementById('topTotal').textContent = money(top.topExpenseTotal) + ' spent';
  } catch (error) {
    showMessage('Error: ' + error.message, true);
  }
}

// ---------- Runs when the page opens ----------
setDates();
loadDashboard();