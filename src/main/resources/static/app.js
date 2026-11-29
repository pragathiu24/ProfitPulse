// ProfitPulse frontend.
// It asks the Java backend for data using fetch() and shows it on the page.

const API = '/api';
let profitChart = null;    // charts are kept here so we can redraw them
let expenseChart = null;
let messageTimer = null;

// ---------- Small helper functions ----------

const $ = id => document.getElementById(id);   // short name for getElementById

// 144930 -> "₹1,44,930"
function money(value) {
  return '\u20B9' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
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
  $('saleDate').value = today();
  $('expenseDate').value = today();
}

// "2026-11" -> "November"
function monthOnly(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'long' });
}

// "2026-11" -> "November 2026"
function monthYear(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

// "2026-11-22" -> "22 Nov 2026"
function niceDate(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Shows a green (success) or red (error) pop-up for 3.5 seconds
function showMessage(text, isError) {
  const box = $('message');
  box.textContent = text;
  box.className = 'toast show ' + (isError ? 'error' : 'success');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { box.className = 'toast'; }, 3500);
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
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.remove('active');
    t.removeAttribute('aria-current');
  });
  $(name).classList.add('active');
  const tab = document.querySelector('[data-page="' + name + '"]');
  tab.classList.add('active');
  tab.setAttribute('aria-current', 'page');
  window.scrollTo(0, 0);

  // Reload fresh data whenever these pages open
  if (name === 'dashboard') loadDashboard();
  if (name === 'reports') loadReports();
}

// ---------- Dashboard ----------

async function loadDashboard() {
  try {
    // Ask the backend for everything at the same time
    const [summary, monthly, top, transactions] = await Promise.all([
      getJson('/summary'),
      getJson('/reports/monthly'),
      getJson('/reports/top'),
      getJson('/transactions')
    ]);

    showHero(summary, monthly);
    showTotals(summary);
    drawProfitChart(monthly);
    drawExpenseChart(top.expenseByCategory);
    showLedger(transactions);
  } catch (error) {
    showMessage('Could not load data. Check that the server is running.', true);
  }
}

// The big sentence and the "where each rupee went" bar
function showHero(summary, monthly) {
  const headline = $('heroHeadline');
  const compare = $('heroCompare');

  if (monthly.length === 0) {
    headline.textContent = 'No entries yet. Add your first sale to see your profit.';
    compare.textContent = '';
  } else {
    // monthly is sorted by month, so the last item is the latest month
    const latest = monthly[monthly.length - 1];
    const word = latest.netProfit >= 0 ? 'kept' : 'lost';
    headline.textContent = 'In ' + monthOnly(latest.month) + ' you ' + word + ' ' +
      money(Math.abs(latest.netProfit)) + ' after all costs.';

    if (monthly.length > 1) {
      const before = monthly[monthly.length - 2];
      const diff = latest.netProfit - before.netProfit;
      if (diff === 0) {
        compare.textContent = 'Same as in ' + monthOnly(before.month) + '.';
      } else {
        compare.textContent = money(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') +
          ' than in ' + monthOnly(before.month) + '.';
      }
    } else {
      compare.textContent = '';
    }
  }

  // Split all sales into: stock cost, running costs and what you kept
  const stock = summary.totalSales - summary.grossProfit;   // money spent buying the goods
  const costs = summary.totalExpenses;                      // rent, electricity, salary...
  const kept = Math.max(summary.netProfit, 0);              // profit (0 if there was a loss)
  const whole = stock + costs + kept;

  function share(amount) {                                  // share of every 100 rupees
    return whole > 0 ? (amount / whole) * 100 : 0;
  }

  $('lgStock').textContent = '\u20B9' + share(stock).toFixed(1) + ' went on buying stock';
  $('lgStockNote').textContent = money(stock) + ' in total';
  $('lgCosts').textContent = '\u20B9' + share(costs).toFixed(1) + ' went on running costs';
  $('lgCostsNote').textContent = money(costs) + ' in expenses';

  if (summary.netProfit >= 0) {
    $('lgKept').textContent = '\u20B9' + share(kept).toFixed(1) + ' stayed with you';
    $('lgKeptNote').textContent = money(summary.netProfit) + ' net profit';
  } else {
    $('lgKept').textContent = 'Nothing stayed with you';
    $('lgKeptNote').textContent = 'You spent ' + money(Math.abs(summary.netProfit)) + ' more than you earned';
  }

  $('splitBar').setAttribute('aria-label',
    'Of every 100 rupees sold: ' + share(stock).toFixed(1) + ' on stock, ' +
    share(costs).toFixed(1) + ' on running costs, ' + share(kept).toFixed(1) + ' kept as profit');

  // Make the bar grow from 0 to its real size (the animation is in the CSS)
  setTimeout(() => {
    $('segStock').style.width = share(stock) + '%';
    $('segCosts').style.width = share(costs) + '%';
    $('segKept').style.width = share(kept) + '%';
  }, 60);
}

// The four totals under the hero
function showTotals(summary) {
  $('totalSales').textContent = money(summary.totalSales);
  $('grossProfit').textContent = money(summary.grossProfit);
  $('totalExpenses').textContent = money(summary.totalExpenses);

  // Net profit is green if positive, red if negative
  const net = $('netProfit');
  net.textContent = money(summary.netProfit);
  net.className = 'num ' + (summary.netProfit >= 0 ? 'profit' : 'loss');
}

function setupCharts() {
  Chart.defaults.font.family = '"Segoe UI", system-ui, sans-serif';
  Chart.defaults.color = '#5F6788';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Chart.defaults.animation = false;
  }
}

function drawProfitChart(monthly) {
  if (typeof Chart === 'undefined') return;   // chart.min.js missing

  const labels = monthly.map(m => {
    const [year, month] = m.month.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  });
  const values = monthly.map(m => m.netProfit);
  const colors = values.map(v => (v >= 0 ? '#167A4E' : '#C23B22'));

  if (profitChart) profitChart.destroy();   // remove the old chart before drawing a new one
  profitChart = new Chart($('profitChart'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{ data: values, backgroundColor: colors, borderRadius: 6, maxBarThickness: 64 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ' Net profit: ' + money(ctx.parsed.y) } }
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          grid: { color: '#E3E8EE' },
          ticks: { callback: value => '\u20B9' + Number(value).toLocaleString('en-IN') }
        }
      }
    }
  });
}

function drawExpenseChart(expenseByCategory) {
  if (typeof Chart === 'undefined') return;

  const labels = Object.keys(expenseByCategory);
  const values = Object.values(expenseByCategory);

  if (expenseChart) expenseChart.destroy();
  expenseChart = new Chart($('expenseChart'), {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: ['#1F2A5C', '#F4B41A', '#4F9DDE', '#8E5BA8', '#8A94A6', '#D6577B'],
        borderColor: '#FFFFFF',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: ctx => ' ' + ctx.label + ': ' + money(ctx.parsed) } }
      }
    }
  });
}

// The ledger table: the 10 newest entries
function showLedger(list) {
  const body = $('transactionBody');
  if (list.length === 0) {
    body.innerHTML = '<tr><td colspan="5" class="empty-row">No entries yet. Add a sale or an expense and it will show up here.</td></tr>';
    return;
  }

  let rows = '';
  for (const t of list.slice(0, 10)) {
    const isSale = t.type === 'SALE';
    const typeWord = isSale ? 'Sale' : 'Expense';
    // t.profitImpact comes from getProfitImpact() in Java:
    // positive for a Sale, negative for an Expense
    const effectClass = t.profitImpact >= 0 ? 'profit' : 'loss';
    const sign = t.profitImpact >= 0 ? '+' : '\u2212';

    rows += '<tr>' +
      '<td>' + niceDate(t.date) + '</td>' +
      '<td><i class="dot ' + typeWord.toLowerCase() + '"></i>' + escapeHtml(t.title) + '<small>' + typeWord + '</small></td>' +
      '<td class="right">' + money(t.amount) + '</td>' +
      '<td class="right ' + effectClass + '">' + sign + money(Math.abs(t.profitImpact)) + '</td>' +
      '<td class="right"><button class="x-btn" aria-label="Delete ' + escapeHtml(t.title) + '" onclick="deleteTransaction(' + t.id + ')">&times;</button></td>' +
      '</tr>';
  }
  body.innerHTML = rows;
}

async function deleteTransaction(id) {
  if (!confirm('Delete this entry?')) return;
  try {
    const response = await fetch(API + '/transactions/' + id, { method: 'DELETE' });
    if (!response.ok) {
      showMessage('Could not delete that entry.', true);
      return;
    }
    showMessage('Entry deleted.', false);
    loadDashboard();
  } catch (error) {
    showMessage('Cannot reach the server.', true);
  }
}

// ---------- Add sale / Add expense: live bill slips ----------

function updateSaleSlip() {
  const name = $('productName').value.trim();
  const qty = Number($('quantity').value);
  const cost = Number($('costPrice').value);
  const sell = Number($('sellingPrice').value);
  const slip = $('saleSlip');

  if (!qty || !sell) {
    slip.innerHTML = '<h2>Sale slip</h2>' +
      '<p class="hint">Enter a quantity and a selling price to see what you keep on this sale.</p>';
    return;
  }

  const customerPays = qty * sell;
  const youSpent = qty * cost;
  const profit = customerPays - youSpent;
  const margin = customerPays > 0 ? (profit / customerPays) * 100 : 0;
  const totalClass = profit >= 0 ? 'profit' : 'loss';

  slip.innerHTML =
    '<h2>' + qty + ' &times; ' + (name ? escapeHtml(name) : 'Item') + '</h2>' +
    '<div class="slip-line"><span>You paid for it</span><span>' + money(youSpent) + '</span></div>' +
    '<div class="slip-line"><span>Customer pays</span><span>' + money(customerPays) + '</span></div>' +
    '<div class="slip-total ' + totalClass + '"><span>' + (profit >= 0 ? 'You keep' : 'You lose') + '</span><span>' + money(Math.abs(profit)) + '</span></div>' +
    '<p class="slip-note">' + (profit >= 0
      ? 'That is a ' + margin.toFixed(1) + '% margin on this sale.'
      : 'You are selling below your cost price.') + '</p>';
}

function updateExpenseSlip() {
  const amount = Number($('amount').value);
  const category = $('category').value;
  const slip = $('expenseSlip');

  if (!amount) {
    slip.innerHTML = '<h2>Expense slip</h2>' +
      '<p class="hint">Enter an amount to see how it changes your profit.</p>';
    return;
  }

  slip.innerHTML =
    '<h2>' + escapeHtml(category) + '</h2>' +
    '<div class="slip-line"><span>Amount paid</span><span>' + money(amount) + '</span></div>' +
    '<div class="slip-total loss"><span>Profit goes down by</span><span>' + money(amount) + '</span></div>' +
    '<p class="slip-note">Expenses are taken off your gross profit to get your net profit.</p>';
}

$('saleForm').addEventListener('input', updateSaleSlip);
$('expenseForm').addEventListener('input', updateExpenseSlip);

// ---------- Saving a sale or an expense ----------

// Sends new data to the backend (POST request). Returns true if it was saved.
async function postData(url, data) {
  try {
    const response = await fetch(API + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    let result = {};
    try { result = await response.json(); } catch (e) { /* no JSON in the reply */ }

    if (!response.ok) {
      // The Java backend sends {"message": "..."} when the input is wrong
      showMessage(result.message || 'That did not work. Check the values and try again.', true);
      return false;
    }
    return true;
  } catch (error) {
    showMessage('Cannot reach the server. Is it running?', true);
    return false;
  }
}

$('saleForm').addEventListener('submit', async (event) => {
  event.preventDefault();   // stop the page from reloading
  const sale = {
    productName: $('productName').value,
    quantity: Number($('quantity').value),
    costPrice: Number($('costPrice').value),
    sellingPrice: Number($('sellingPrice').value),
    date: $('saleDate').value
  };
  const saved = await postData('/sales', sale);
  if (saved) {
    const profit = sale.quantity * (sale.sellingPrice - sale.costPrice);
    showMessage('Sale saved. You keep ' + money(profit) + ' on it.', false);
    event.target.reset();
    setDates();
    updateSaleSlip();
  }
});

$('expenseForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const expense = {
    category: $('category').value,
    amount: Number($('amount').value),
    description: $('description').value,
    date: $('expenseDate').value
  };
  const saved = await postData('/expenses', expense);
  if (saved) {
    showMessage('Expense saved. Your profit goes down by ' + money(expense.amount) + '.', false);
    event.target.reset();
    setDates();
    updateExpenseSlip();
  }
});

// ---------- Reports page ----------

async function loadReports() {
  try {
    const [monthly, top] = await Promise.all([
      getJson('/reports/monthly'),
      getJson('/reports/top')
    ]);

    // Two sentences: best seller and biggest expense
    if (top.bestProduct === '-') {
      $('factBest').textContent = 'Add a sale to see your best seller.';
    } else {
      $('factBest').innerHTML = 'Your best seller is <strong>' + escapeHtml(top.bestProduct) +
        '</strong>, with ' + top.bestProductQuantity.toLocaleString('en-IN') + ' units sold.';
    }
    if (top.topExpenseCategory === '-') {
      $('factExpense').textContent = 'Add an expense to see where your money goes.';
    } else {
      $('factExpense').innerHTML = 'Your biggest expense is <strong>' + escapeHtml(top.topExpenseCategory) +
        '</strong>, at ' + money(top.topExpenseTotal) + ' in total.';
    }

    // Month-by-month table
    let rows = '';
    for (const m of monthly) {
      const cls = m.netProfit >= 0 ? 'profit' : 'loss';
      rows += '<tr>' +
        '<td>' + monthYear(m.month) + '</td>' +
        '<td class="right">' + money(m.sales) + '</td>' +
        '<td class="right">' + money(m.grossProfit) + '</td>' +
        '<td class="right">' + money(m.expenses) + '</td>' +
        '<td class="right ' + cls + '">' + money(m.netProfit) + '</td>' +
        '</tr>';
    }
    if (rows === '') {
      rows = '<tr><td colspan="5" class="empty-row">No months to show yet.</td></tr>';
    }
    $('monthlyBody').innerHTML = rows;
  } catch (error) {
    showMessage('Could not load reports. Check that the server is running.', true);
  }
}

// ---------- Runs when the page opens ----------
if (typeof Chart !== 'undefined') setupCharts();
setDates();
updateSaleSlip();
updateExpenseSlip();
loadDashboard();