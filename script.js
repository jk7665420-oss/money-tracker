"use strict";

/**
 * Money Tracker - Core Transaction Logic (Phase 4)
 * Pure Vanilla JavaScript - In-memory state (no database integration).
 */

/* --------------------------------------------------------------------------
 * 1. Configuration & Application State
 * -------------------------------------------------------------------------- */

const APP_CONFIG = {
  name: "Money Tracker",
  phase: 4,
  version: "0.4.0",
};

const TRANSACTION_TYPES = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
];

const CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Education",
  "Personal",
  "Other",
];

// In-memory list of transactions (no database integration)
let transactions = [];
let nextTransactionId = 1;

// Reusable formatters for Indian Rupees (INR) and readable dates
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/* --------------------------------------------------------------------------
 * 2. Formatting Helpers
 * -------------------------------------------------------------------------- */

/**
 * Formats a numeric value as Indian Rupees (e.g., ₹12,500.00).
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable date (e.g., 26 Dec 2026).
 * Parses components in local time to avoid timezone day-shift bugs.
 * @param {string} isoDate
 * @returns {string}
 */
function formatDate(isoDate) {
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }

  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  return dateFormatter.format(dateObj);
}

/**
 * Returns today's date in YYYY-MM-DD format for the date input default.
 * @returns {string}
 */
function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Capitalizes the first letter of a word (e.g., "income" -> "Income").
 * @param {string} text
 * @returns {string}
 */
function capitalize(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/* --------------------------------------------------------------------------
 * 3. DOM Element Helpers
 * -------------------------------------------------------------------------- */

/**
 * Retrieves commonly used DOM elements in one place.
 */
function getElements() {
  return {
    form: document.getElementById("transaction-form"),
    typeSelect: document.getElementById("transaction-type"),
    amountInput: document.getElementById("transaction-amount"),
    categorySelect: document.getElementById("transaction-category"),
    dateInput: document.getElementById("transaction-date"),
    descriptionInput: document.getElementById("transaction-description"),
    feedback: document.getElementById("form-feedback"),
    totalBalance: document.getElementById("total-balance"),
    totalIncome: document.getElementById("total-income"),
    totalExpenses: document.getElementById("total-expenses"),
    totalSavings: document.getElementById("total-savings"),
    transactionCount: document.getElementById("transaction-count"),
    tbody: document.getElementById("transactions-tbody"),
    emptyState: document.getElementById("transactions-empty-state"),
    yearElement: document.getElementById("current-year"),
  };
}

/**
 * Replaces a <select> element's options using a clean list of { value, label } items.
 * @param {HTMLSelectElement | null} selectElement
 * @param {string} placeholder
 * @param {Array<{ value: string, label: string }>} options
 */
function populateSelect(selectElement, placeholder, options) {
  if (!selectElement) return;

  selectElement.textContent = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = placeholder;
  selectElement.appendChild(defaultOption);

  options.forEach(({ value, label }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    selectElement.appendChild(option);
  });
}

/**
 * Ensures Type and Category dropdowns match Phase 4 requirements
 * without modifying index.html.
 * @param {ReturnType<typeof getElements>} elements
 */
function syncFormOptions(elements) {
  populateSelect(elements.typeSelect, "Select type", TRANSACTION_TYPES);
  populateSelect(
    elements.categorySelect,
    "Select category",
    CATEGORIES.map((category) => ({ value: category, label: category }))
  );

  if (elements.dateInput && !elements.dateInput.value) {
    elements.dateInput.value = getTodayISO();
  }
}

/**
 * Shows a status message inside the form feedback area.
 * @param {HTMLElement | null} feedbackEl
 * @param {string} message
 * @param {"error" | "success" | "clear"} status
 */
function setFormFeedback(feedbackEl, message, status) {
  if (!feedbackEl) return;

  feedbackEl.classList.remove("is-error", "is-success");

  if (status === "clear") {
    feedbackEl.textContent = "";
    return;
  }

  feedbackEl.textContent = message;
  feedbackEl.classList.add(status === "error" ? "is-error" : "is-success");
}

/* --------------------------------------------------------------------------
 * 4. Validation & Calculations
 * -------------------------------------------------------------------------- */

/**
 * Reads and validates transaction data from the form.
 * @param {ReturnType<typeof getElements>} elements
 * @returns {{ valid: true, data: object } | { valid: false, error: string }}
 */
function getValidatedTransactionData(elements) {
  const type = elements.typeSelect.value.trim().toLowerCase();
  const rawAmount = elements.amountInput.value.trim();
  const amount = Number(rawAmount);
  const category = elements.categorySelect.value.trim();
  const date = elements.dateInput.value.trim();
  const description = elements.descriptionInput.value.trim();

  if (!type || !TRANSACTION_TYPES.some((item) => item.value === type)) {
    return { valid: false, error: "Please select a transaction type (Income or Expense)." };
  }

  if (rawAmount === "" || !Number.isFinite(amount) || amount <= 0) {
    return { valid: false, error: "Please enter a valid positive amount greater than 0." };
  }

  if (!category || !CATEGORIES.includes(category)) {
    return { valid: false, error: "Please select a valid category." };
  }

  if (!date) {
    return { valid: false, error: "Please choose a transaction date." };
  }

  if (!description) {
    return { valid: false, error: "Please enter a short description." };
  }

  return {
    valid: true,
    data: {
      type,
      amount: Math.round(amount * 100) / 100,
      category,
      date,
      description,
    },
  };
}

/**
 * Sums amounts for a given transaction type ("income" or "expense").
 * @param {Array<object>} list
 * @param {"income" | "expense"} type
 * @returns {number}
 */
function calculateTotalByType(list, type) {
  return list
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

/**
 * Computes all dashboard financial totals from the current transactions list.
 * Balance = Total Income - Total Expenses
 * Savings = Total Income - Total Expenses
 * @param {Array<object>} list
 * @returns {{ totalIncome: number, totalExpenses: number, balance: number, savings: number }}
 */
function calculateSummary(list) {
  const totalIncome = calculateTotalByType(list, "income");
  const totalExpenses = calculateTotalByType(list, "expense");
  const balance = totalIncome - totalExpenses;
  const savings = totalIncome - totalExpenses;

  return { totalIncome, totalExpenses, balance, savings };
}

/* --------------------------------------------------------------------------
 * 5. State Mutations (Add & Delete)
 * -------------------------------------------------------------------------- */

/**
 * Adds a new transaction record to the list.
 * @param {object} data
 */
function addTransaction(data) {
  const newTransaction = {
    id: nextTransactionId++,
    ...data,
  };

  transactions.push(newTransaction);
  return newTransaction;
}

/**
 * Deletes a transaction by its ID.
 * @param {number} id
 * @returns {boolean} True if a transaction was removed.
 */
function deleteTransaction(id) {
  const initialLength = transactions.length;
  transactions = transactions.filter((transaction) => transaction.id !== id);
  return transactions.length < initialLength;
}

/* --------------------------------------------------------------------------
 * 6. Rendering Functions
 * -------------------------------------------------------------------------- */

/**
 * Updates the four dashboard summary cards with calculated INR totals.
 * @param {ReturnType<typeof getElements>} elements
 */
function updateSummaryCards(elements) {
  const { totalIncome, totalExpenses, balance, savings } = calculateSummary(transactions);

  if (elements.totalBalance) {
    elements.totalBalance.textContent = formatCurrency(balance);
  }
  if (elements.totalIncome) {
    elements.totalIncome.textContent = formatCurrency(totalIncome);
  }
  if (elements.totalExpenses) {
    elements.totalExpenses.textContent = formatCurrency(totalExpenses);
  }
  if (elements.totalSavings) {
    elements.totalSavings.textContent = formatCurrency(savings);
  }
}

/**
 * Creates a single table row (<tr>) safely using DOM methods.
 * @param {object} transaction
 * @returns {HTMLTableRowElement}
 */
function createTransactionRow(transaction) {
  const row = document.createElement("tr");

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(transaction.date);

  const descriptionCell = document.createElement("td");
  descriptionCell.textContent = transaction.description;

  const categoryCell = document.createElement("td");
  categoryCell.textContent = transaction.category;

  const typeCell = document.createElement("td");
  const typeBadge = document.createElement("span");
  typeBadge.className = `type-badge type-badge--${transaction.type}`;
  typeBadge.textContent = capitalize(transaction.type);
  typeCell.appendChild(typeBadge);

  const amountCell = document.createElement("td");
  amountCell.className = `amount--${transaction.type}`;
  const sign = transaction.type === "income" ? "+" : "-";
  amountCell.textContent = `${sign}${formatCurrency(transaction.amount)}`;

  const actionCell = document.createElement("td");
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger";
  deleteBtn.textContent = "Delete";
  deleteBtn.dataset.deleteId = String(transaction.id);
  deleteBtn.setAttribute("aria-label", `Delete ${transaction.description}`);
  actionCell.appendChild(deleteBtn);

  row.append(dateCell, descriptionCell, categoryCell, typeCell, amountCell, actionCell);
  return row;
}

/**
 * Renders the transaction history table, count badge, and empty state message.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderTransactions(elements) {
  if (!elements.tbody) return;

  elements.tbody.textContent = "";

  const count = transactions.length;
  if (elements.transactionCount) {
    elements.transactionCount.textContent = `${count} ${count === 1 ? "transaction" : "transactions"}`;
  }

  if (elements.emptyState) {
    elements.emptyState.classList.toggle("is-hidden", count > 0);
  }

  if (count === 0) return;

  // Show newest transaction dates first
  const sortedTransactions = [...transactions].sort((a, b) =>
    b.date.localeCompare(a.date) || b.id - a.id
  );

  sortedTransactions.forEach((transaction) => {
    elements.tbody.appendChild(createTransactionRow(transaction));
  });
}

/**
 * Updates both the summary cards and the transaction table together.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderDashboard(elements) {
  updateSummaryCards(elements);
  renderTransactions(elements);
}

/* --------------------------------------------------------------------------
 * 7. Event Handlers & Existing Setup Helpers
 * -------------------------------------------------------------------------- */

/**
 * Handles Add Transaction form submission.
 * @param {SubmitEvent} event
 * @param {ReturnType<typeof getElements>} elements
 */
function handleFormSubmit(event, elements) {
  event.preventDefault();

  const result = getValidatedTransactionData(elements);
  if (!result.valid) {
    setFormFeedback(elements.feedback, result.error, "error");
    return;
  }

  addTransaction(result.data);
  renderDashboard(elements);

  elements.form.reset();
  if (elements.dateInput) {
    elements.dateInput.value = getTodayISO();
  }

  setFormFeedback(
    elements.feedback,
    `${capitalize(result.data.type)} of ${formatCurrency(result.data.amount)} added.`,
    "success"
  );
}

/**
 * Handles Delete button clicks via event delegation on the table body.
 * @param {MouseEvent} event
 * @param {ReturnType<typeof getElements>} elements
 */
function handleTableClick(event, elements) {
  const deleteBtn = event.target.closest("button[data-delete-id]");
  if (!deleteBtn) return;

  const id = Number(deleteBtn.dataset.deleteId);
  if (!Number.isInteger(id)) return;

  if (deleteTransaction(id)) {
    renderDashboard(elements);
    setFormFeedback(elements.feedback, "Transaction deleted.", "success");
  }
}

/**
 * Updates the footer copyright year to match the current year.
 * @param {HTMLElement | null} yearElement
 */
function updateFooterYear(yearElement) {
  if (!yearElement) return;
  yearElement.textContent = String(new Date().getFullYear());
}

/**
 * Highlights the active navigation link when a user clicks a sidebar link.
 */
function setupNavigationHighlight() {
  const navLinks = document.querySelectorAll(".nav-link");
  if (navLinks.length === 0) return;

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.forEach((item) => {
        item.classList.remove("is-active");
        item.removeAttribute("aria-current");
      });

      link.classList.add("is-active");
      link.setAttribute("aria-current", "location");
    });
  });
}

/**
 * Main startup function for Money Tracker.
 */
function initApp() {
  const elements = getElements();

  updateFooterYear(elements.yearElement);
  setupNavigationHighlight();
  syncFormOptions(elements);
  renderDashboard(elements);

  if (elements.form) {
    elements.form.addEventListener("submit", (event) => handleFormSubmit(event, elements));
    elements.form.addEventListener("reset", () => {
      setFormFeedback(elements.feedback, "", "clear");
      setTimeout(() => {
        if (elements.dateInput && !elements.dateInput.value) {
          elements.dateInput.value = getTodayISO();
        }
      }, 0);
    });
  }

  if (elements.tbody) {
    elements.tbody.addEventListener("click", (event) => handleTableClick(event, elements));
  }

  console.info(`${APP_CONFIG.name} v${APP_CONFIG.version} (Phase ${APP_CONFIG.phase}) ready.`);
}

document.addEventListener("DOMContentLoaded", initApp);
