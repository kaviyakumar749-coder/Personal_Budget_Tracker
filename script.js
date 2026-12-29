const STORAGE_KEY = "personalBudgetTrackerTransactions";

const form = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const filterInput = document.getElementById("filter");
const listElement = document.getElementById("transaction-list");
const messageElement = document.getElementById("form-message");

let transactions = loadTransactions();

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

dateInput.value = localDateString();
document.getElementById("today").textContent = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric"
}).format(new Date());

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
  }).format(value);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

function updateSummary() {
  const totalIncome = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const totalExpenses = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  document.getElementById("income").textContent = formatMoney(totalIncome);
  document.getElementById("expenses").textContent = formatMoney(totalExpenses);
  document.getElementById("balance").textContent = formatMoney(totalIncome - totalExpenses);
}

function renderTransactions() {
  const filter = filterInput.value;
  const visibleTransactions = transactions
    .filter(item => filter === "all" || item.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  if (visibleTransactions.length === 0) {
    listElement.innerHTML = `
      <div class="empty-state">
        <span>◎</span>
        <strong>${transactions.length ? "No matching transactions" : "No transactions yet"}</strong>
        <p>${transactions.length ? "Try another filter." : "Add your first income or expense to get started."}</p>
      </div>`;
  } else {
    listElement.innerHTML = visibleTransactions.map(item => {
      const symbol = item.type === "income" ? "↙" : "↗";
      const sign = item.type === "income" ? "+" : "−";
      return `
        <article class="transaction-item">
          <div class="transaction-icon" aria-hidden="true">${symbol}</div>
          <div class="transaction-info">
            <strong>${escapeHTML(item.description)}</strong>
            <span>${escapeHTML(item.category)} • ${formatDate(item.date)}</span>
          </div>
          <div class="transaction-right">
            <span class="transaction-amount ${item.type}">${sign}${formatMoney(item.amount)}</span>
            <button class="delete-button" type="button" data-delete="${item.id}" aria-label="Delete ${escapeHTML(item.description)}">Delete</button>
          </div>
        </article>`;
    }).join("");
  }

  document.getElementById("transaction-count").textContent =
    `${transactions.length} ${transactions.length === 1 ? "transaction" : "transactions"}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function refresh() {
  updateSummary();
  renderTransactions();
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    messageElement.textContent = "Please enter a description, valid amount and date.";
    return;
  }

  transactions.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    description,
    amount,
    type: typeInput.value,
    category: categoryInput.value,
    date
  });

  saveTransactions();
  refresh();
  form.reset();
  dateInput.value = localDateString();
  messageElement.textContent = "Transaction added successfully!";
  descriptionInput.focus();
});

filterInput.addEventListener("change", renderTransactions);

listElement.addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-delete]");
  if (!deleteButton) return;

  const id = Number(deleteButton.dataset.delete);
  transactions = transactions.filter(item => item.id !== id);
  saveTransactions();
  refresh();
});

document.getElementById("clear-all").addEventListener("click", () => {
  if (!transactions.length) return;
  if (window.confirm("Are you sure you want to delete all transactions?")) {
    transactions = [];
    saveTransactions();
    refresh();
    messageElement.textContent = "All transactions cleared.";
  }
});

refresh();
