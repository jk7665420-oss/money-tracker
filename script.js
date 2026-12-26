"use strict";

/**
 * Money Tracker - Advanced Financial Management (Phase 6)
 * Pure Vanilla JavaScript + Chart.js + Browser LocalStorage (no backend/database).
 */

/* --------------------------------------------------------------------------
 * 1. Configuration & Application State
 * -------------------------------------------------------------------------- */

const APP_CONFIG = {
  name: "Money Tracker",
  phase: 6,
  version: "0.6.0",
};

const STORAGE_KEY = "money_tracker_transactions";
const SAVINGS_STORAGE_KEY = "money_tracker_savings_goal";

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

const CATEGORY_COLORS = {
  Food: "#ef4444",
  Travel: "#f59e0b",
  Shopping: "#8b5cf6",
  Education: "#2563eb",
  Personal: "#0d9488",
  Other: "#64748b",
};

// In-memory state synced with LocalStorage
let transactions = [];
let nextTransactionId = 1;
let savingsGoal = { target: 0, saved: 0 };

// Active table filters (never alter saved LocalStorage transactions)
const activeFilters = {
  search: "",
  type: "all",
  category: "all",
  dateFrom: "",
  dateTo: "",
};

// Chart.js instances so updates destroy/redraw cleanly
let categoryPieChart = null;
let monthlyBarChart = null;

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

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  year: "numeric",
});

/* --------------------------------------------------------------------------
 * 2. Formatting & Date Helpers
 * -------------------------------------------------------------------------- */

/**
 * Rounds currency calculations to 2 decimal places and normalizes -0 to 0.
 * Prevents floating-point artifacts like 0.30000000000000004 or -₹0.00.
 * @param {number} value
 * @returns {number}
 */
function roundCurrency(value) {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Formats a numeric value as Indian Rupees (e.g., ₹12,500.00).
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  return currencyFormatter.format(roundCurrency(amount));
}

/**
 * Parses a YYYY-MM-DD string safely in local time to avoid timezone shifts.
 * @param {string} isoDate
 * @returns {Date | null}
 */
function parseISODate(isoDate) {
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable date (e.g., 26 Dec 2026).
 * @param {string} isoDate
 * @returns {string}
 */
function formatDate(isoDate) {
  const dateObj = parseISODate(isoDate);
  return dateObj ? dateFormatter.format(dateObj) : isoDate;
}

/**
 * Formats a YYYY-MM month key into a short readable label (e.g., Dec 2026).
 * @param {string} monthKey
 * @returns {string}
 */
function formatMonthLabel(monthKey) {
  const parts = String(monthKey).split("-").map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return monthKey;
  return monthFormatter.format(new Date(parts[0], parts[1] - 1, 1));
}

/**
 * Returns today's date in YYYY-MM-DD format.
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
 * Returns current month in YYYY-MM format.
 * @returns {string}
 */
function getCurrentMonthKey() {
  return getTodayISO().slice(0, 7);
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
    // Filter controls
    filterSearch: document.getElementById("filter-search"),
    filterType: document.getElementById("filter-type"),
    filterCategory: document.getElementById("filter-category"),
    filterDateFrom: document.getElementById("filter-date-from"),
    filterDateTo: document.getElementById("filter-date-to"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    // Categories breakdown
    categoryBreakdown: document.getElementById("category-breakdown"),
    // Reports & charts
    reportMonth: document.getElementById("report-month"),
    monthlyIncome: document.getElementById("monthly-income"),
    monthlyExpenses: document.getElementById("monthly-expenses"),
    monthlyNet: document.getElementById("monthly-net"),
    monthlyCount: document.getElementById("monthly-count"),
    weeklyExpenses: document.getElementById("weekly-expenses"),
    yearlyExpenses: document.getElementById("yearly-expenses"),
    yearlyExpensesLabel: document.getElementById("yearly-expenses-label"),
    pieCanvas: document.getElementById("category-pie-chart"),
    pieEmpty: document.getElementById("pie-chart-empty"),
    barCanvas: document.getElementById("monthly-bar-chart"),
    barEmpty: document.getElementById("bar-chart-empty"),
    // Savings goal
    goalTargetDisplay: document.getElementById("goal-target-display"),
    goalSavedDisplay: document.getElementById("goal-saved-display"),
    goalRemainingDisplay: document.getElementById("goal-remaining-display"),
    goalProgressPercent: document.getElementById("goal-progress-percent"),
    goalProgressbar: document.getElementById("goal-progressbar"),
    goalProgressFill: document.getElementById("goal-progress-fill"),
    goalStatusText: document.getElementById("goal-status-text"),
    savingsTargetForm: document.getElementById("savings-target-form"),
    goalTargetInput: document.getElementById("goal-target-input"),
    savingsAddForm: document.getElementById("savings-add-form"),
    goalAddInput: document.getElementById("goal-add-input"),
    goalResetBtn: document.getElementById("goal-reset-btn"),
    savingsFeedback: document.getElementById("savings-feedback"),
  };
}

/**
 * Replaces a <select> element's options using { value, label } items.
 * @param {HTMLSelectElement | null} selectElement
 * @param {string} placeholder
 * @param {Array<{ value: string, label: string }>} options
 * @param {string} [placeholderValue=""]
 */
function populateSelect(selectElement, placeholder, options, placeholderValue = "") {
  if (!selectElement) return;

  selectElement.textContent = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = placeholderValue;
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
 * Configures form and filter dropdown options cleanly.
 * @param {ReturnType<typeof getElements>} elements
 */
function syncFormOptions(elements) {
  const categoryOptions = CATEGORIES.map((category) => ({
    value: category,
    label: category,
  }));

  populateSelect(elements.typeSelect, "Select type", TRANSACTION_TYPES);
  populateSelect(elements.categorySelect, "Select category", categoryOptions);
  populateSelect(elements.filterCategory, "All Categories", categoryOptions, "all");

  if (elements.dateInput && !elements.dateInput.value) {
    elements.dateInput.value = getTodayISO();
  }

  if (elements.reportMonth && !elements.reportMonth.value) {
    elements.reportMonth.value = getCurrentMonthKey();
  }
}

/**
 * Shows a status message inside a feedback area.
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
 * 4. Validation & Calculation Helpers
 * -------------------------------------------------------------------------- */

/**
 * Reads and validates transaction data from the Add Transaction form.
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

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !parseISODate(date)) {
    return { valid: false, error: "Please choose a valid transaction date." };
  }

  if (!description) {
    return { valid: false, error: "Please enter a short description." };
  }

  return {
    valid: true,
    data: {
      type,
      amount: roundCurrency(amount),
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
  const total = list
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  return roundCurrency(total);
}

/**
 * Computes overall dashboard totals from the full saved transactions list.
 * @param {Array<object>} list
 */
function calculateSummary(list) {
  const totalIncome = calculateTotalByType(list, "income");
  const totalExpenses = calculateTotalByType(list, "expense");
  const balance = roundCurrency(totalIncome - totalExpenses);
  const savings = roundCurrency(totalIncome - totalExpenses);

  return { totalIncome, totalExpenses, balance, savings };
}

/**
 * Checks if an identical transaction already exists in the list.
 * Matches type, amount, category, date, and case-insensitive description.
 * @param {object} data
 * @returns {object | undefined}
 */
function findDuplicateTransaction(data) {
  const normalizedDesc = data.description.trim().toLowerCase();
  return transactions.find(
    (item) =>
      item.type === data.type &&
      roundCurrency(item.amount) === roundCurrency(data.amount) &&
      item.category === data.category &&
      item.date === data.date &&
      item.description.trim().toLowerCase() === normalizedDesc
  );
}

/**
 * Computes expense totals and counts for every supported category.
 * @param {Array<object>} list
 */
function calculateCategoryExpenses(list) {
  const expenseMap = Object.fromEntries(
    CATEGORIES.map((category) => [category, { category, total: 0, count: 0 }])
  );

  let grandTotal = 0;

  list
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      if (!expenseMap[item.category]) return;
      expenseMap[item.category].total += item.amount;
      expenseMap[item.category].count += 1;
      grandTotal += item.amount;
    });

  return {
    grandTotal,
    items: CATEGORIES.map((category) => {
      const entry = expenseMap[category];
      const share = grandTotal > 0 ? (entry.total / grandTotal) * 100 : 0;
      return { ...entry, share };
    }),
  };
}

/**
 * Filters transactions based on search, type, category, and date range.
 * Never mutates the original saved transactions array.
 * @param {Array<object>} list
 * @param {typeof activeFilters} filters
 * @returns {Array<object>}
 */
function getFilteredTransactions(list, filters) {
  const query = filters.search.trim().toLowerCase();

  return list.filter((transaction) => {
    if (query && !transaction.description.toLowerCase().includes(query)) {
      return false;
    }

    if (filters.type !== "all" && transaction.type !== filters.type) {
      return false;
    }

    if (filters.category !== "all" && transaction.category !== filters.category) {
      return false;
    }

    if (filters.dateFrom && transaction.date < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && transaction.date > filters.dateTo) {
      return false;
    }

    return true;
  });
}

/**
 * Checks whether any transaction filter is currently active.
 * @returns {boolean}
 */
function hasActiveFilters() {
  return Boolean(
    activeFilters.search.trim() ||
      activeFilters.type !== "all" ||
      activeFilters.category !== "all" ||
      activeFilters.dateFrom ||
      activeFilters.dateTo
  );
}

/**
 * Groups transactions by YYYY-MM month key for bar charts and reports.
 * @param {Array<object>} list
 */
function calculateMonthlyTotals(list) {
  const monthsMap = new Map();

  list.forEach((transaction) => {
    const monthKey = transaction.date.slice(0, 7);
    if (!monthsMap.has(monthKey)) {
      monthsMap.set(monthKey, { monthKey, income: 0, expense: 0, count: 0 });
    }

    const bucket = monthsMap.get(monthKey);
    bucket[transaction.type] += transaction.amount;
    bucket.count += 1;
  });

  return Array.from(monthsMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );
}

/**
 * Calculates weekly (last 7 days inclusive) and yearly expense totals.
 * @param {Array<object>} list
 * @param {number} selectedYear
 */
function calculatePeriodExpenses(list, selectedYear) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);

  let weeklyExpenses = 0;
  let yearlyExpenses = 0;

  list
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const dateObj = parseISODate(item.date);
      if (!dateObj) return;

      if (dateObj >= weekStart && dateObj <= today) {
        weeklyExpenses += item.amount;
      }

      if (dateObj.getFullYear() === selectedYear) {
        yearlyExpenses += item.amount;
      }
    });

  return { weeklyExpenses, yearlyExpenses };
}

/**
 * Computes savings goal progress percentage and remaining amount.
 * @param {{ target: number, saved: number }} goal
 */
function calculateSavingsProgress(goal) {
  const target = Math.max(0, Number(goal.target) || 0);
  const saved = Math.max(0, Number(goal.saved) || 0);
  const remaining = Math.max(0, target - saved);
  const rawPercent = target > 0 ? (saved / target) * 100 : 0;
  const displayPercent = Math.round(rawPercent * 10) / 10;
  const barPercent = Math.min(100, rawPercent);

  return { target, saved, remaining, displayPercent, barPercent };
}

/* --------------------------------------------------------------------------
 * 5. LocalStorage Helpers
 * -------------------------------------------------------------------------- */

/**
 * Checks whether a parsed object matches the expected transaction shape.
 * @param {unknown} item
 * @returns {boolean}
 */
function isValidTransaction(item) {
  if (!item || typeof item !== "object") return false;

  return (
    Number.isInteger(item.id) &&
    item.id > 0 &&
    TRANSACTION_TYPES.some((t) => t.value === item.type) &&
    typeof item.amount === "number" &&
    Number.isFinite(item.amount) &&
    item.amount > 0 &&
    typeof item.category === "string" &&
    CATEGORIES.includes(item.category) &&
    typeof item.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    typeof item.description === "string" &&
    item.description.trim() !== ""
  );
}

/**
 * Determines the next safe numeric ID based on saved transactions.
 * @param {Array<object>} list
 * @returns {number}
 */
function getNextTransactionId(list) {
  if (list.length === 0) return 1;
  return Math.max(...list.map((item) => item.id)) + 1;
}

/**
 * Saves transactions to LocalStorage using JSON.stringify().
 * @param {Array<object>} list
 * @returns {boolean}
 */
function saveTransactions(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (error) {
    console.error("Failed to save transactions to LocalStorage:", error);
    return false;
  }
}

/**
 * Loads transactions safely from LocalStorage using JSON.parse().
 * @returns {Array<object>}
 */
function loadTransactions() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) return [];

    const parsedData = JSON.parse(rawData);
    if (!Array.isArray(parsedData)) {
      console.warn("Saved transaction data is not a list; ignoring corrupted data.");
      return [];
    }

    return parsedData.filter(isValidTransaction);
  } catch (error) {
    console.warn("Could not read transactions from LocalStorage:", error);
    return [];
  }
}

/**
 * Saves the savings goal object to LocalStorage.
 * @param {{ target: number, saved: number }} goal
 * @returns {boolean}
 */
function saveSavingsGoal(goal) {
  try {
    localStorage.setItem(SAVINGS_STORAGE_KEY, JSON.stringify(goal));
    return true;
  } catch (error) {
    console.error("Failed to save savings goal to LocalStorage:", error);
    return false;
  }
}

/**
 * Loads the savings goal safely from LocalStorage.
 * @returns {{ target: number, saved: number }}
 */
function loadSavingsGoal() {
  try {
    const rawData = localStorage.getItem(SAVINGS_STORAGE_KEY);
    if (!rawData) return { target: 0, saved: 0 };

    const parsed = JSON.parse(rawData);
    if (!parsed || typeof parsed !== "object") return { target: 0, saved: 0 };

    const target = Number(parsed.target);
    const saved = Number(parsed.saved);

    return {
      target: Number.isFinite(target) && target >= 0 ? target : 0,
      saved: Number.isFinite(saved) && saved >= 0 ? saved : 0,
    };
  } catch (error) {
    console.warn("Could not read savings goal from LocalStorage:", error);
    return { target: 0, saved: 0 };
  }
}

/* --------------------------------------------------------------------------
 * 6. State Mutations (Add & Delete)
 * -------------------------------------------------------------------------- */

/**
 * Adds a new transaction and persists the full list to LocalStorage.
 * @param {object} data
 */
function addTransaction(data) {
  const newTransaction = {
    id: nextTransactionId,
    ...data,
  };

  const updatedList = [...transactions, newTransaction];
  if (!saveTransactions(updatedList)) {
    return {
      ok: false,
      error: "Could not save transaction to browser storage. Please check storage space.",
    };
  }

  transactions = updatedList;
  nextTransactionId += 1;
  return { ok: true, transaction: newTransaction };
}

/**
 * Deletes a transaction by its ID and updates LocalStorage.
 * @param {number} id
 */
function deleteTransaction(id) {
  const updatedList = transactions.filter((transaction) => transaction.id !== id);
  if (updatedList.length === transactions.length) {
    return { ok: false, error: "Transaction not found." };
  }

  if (!saveTransactions(updatedList)) {
    return {
      ok: false,
      error: "Could not update browser storage. Transaction was not deleted.",
    };
  }

  transactions = updatedList;
  return { ok: true };
}

/* --------------------------------------------------------------------------
 * 7. Rendering Functions (Cards, Table, Categories, Reports, Charts, Goal)
 * -------------------------------------------------------------------------- */

/**
 * Updates the four dashboard summary cards using the full saved transaction list.
 * @param {ReturnType<typeof getElements>} elements
 */
function updateSummaryCards(elements) {
  const { totalIncome, totalExpenses, balance, savings } = calculateSummary(transactions);

  if (elements.totalBalance) {
    elements.totalBalance.textContent = formatCurrency(balance);
    elements.totalBalance.classList.toggle("is-negative", balance < 0);
  }
  if (elements.totalIncome) elements.totalIncome.textContent = formatCurrency(totalIncome);
  if (elements.totalExpenses) elements.totalExpenses.textContent = formatCurrency(totalExpenses);
  if (elements.totalSavings) {
    elements.totalSavings.textContent = formatCurrency(savings);
    elements.totalSavings.classList.toggle("is-negative", savings < 0);
  }
}

/**
 * Creates a single table row safely using DOM methods.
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
 * Renders the filtered transaction history table and empty state message.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderTransactions(elements) {
  if (!elements.tbody) return;

  elements.tbody.textContent = "";

  const filtered = getFilteredTransactions(transactions, activeFilters);
  const totalCount = transactions.length;
  const shownCount = filtered.length;

  if (elements.transactionCount) {
    elements.transactionCount.textContent = hasActiveFilters()
      ? `${shownCount} of ${totalCount} shown`
      : `${totalCount} ${totalCount === 1 ? "transaction" : "transactions"}`;
  }

  if (elements.emptyState) {
    elements.emptyState.classList.toggle("is-hidden", shownCount > 0);

    const titleEl = elements.emptyState.querySelector(".empty-state-title");
    const textEl = elements.emptyState.querySelector(".empty-state-text");
    const hasInvalidDateRange =
      Boolean(activeFilters.dateFrom && activeFilters.dateTo) &&
      activeFilters.dateFrom > activeFilters.dateTo;

    if (hasInvalidDateRange) {
      if (titleEl) titleEl.textContent = "Invalid date range";
      if (textEl) textEl.textContent = "From Date cannot be later than To Date. Please adjust the dates.";
    } else if (totalCount > 0 && shownCount === 0) {
      if (titleEl) titleEl.textContent = "No matching transactions";
      if (textEl) textEl.textContent = "Try adjusting your search or clearing the active filters.";
    } else {
      if (titleEl) titleEl.textContent = "No transactions yet";
      if (textEl) textEl.textContent = "Add your first transaction using the form above to see it listed here.";
    }
  }

  if (shownCount === 0) return;

  const sorted = [...filtered].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id
  );

  sorted.forEach((transaction) => {
    elements.tbody.appendChild(createTransactionRow(transaction));
  });
}

/**
 * Renders the category-wise expense breakdown cards.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderCategoryBreakdown(elements) {
  if (!elements.categoryBreakdown) return;

  elements.categoryBreakdown.textContent = "";
  const { items } = calculateCategoryExpenses(transactions);

  items.forEach(({ category, total, count, share }) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "category-card";
    card.dataset.categoryFilter = category;
    card.setAttribute("aria-label", `Filter transactions by ${category}`);

    const top = document.createElement("div");
    top.className = "category-card-top";

    const name = document.createElement("span");
    name.className = "category-card-name";
    name.textContent = category;

    const shareEl = document.createElement("span");
    shareEl.className = "category-card-share";
    shareEl.textContent = `${share.toFixed(1)}%`;

    top.append(name, shareEl);

    const amount = document.createElement("span");
    amount.className = "category-card-amount";
    amount.textContent = formatCurrency(total);

    const track = document.createElement("div");
    track.className = "mini-progress-track";
    const fill = document.createElement("div");
    fill.className = "mini-progress-fill";
    fill.style.width = `${Math.min(100, share)}%`;
    fill.style.backgroundColor = CATEGORY_COLORS[category] || "#dc2626";
    track.appendChild(fill);

    const meta = document.createElement("span");
    meta.className = "category-card-meta";
    meta.textContent = `${count} ${count === 1 ? "expense" : "expenses"}`;

    card.append(top, amount, track, meta);
    elements.categoryBreakdown.appendChild(card);
  });
}

/**
 * Renders the monthly summary KPIs and weekly/yearly expense summaries.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderReportsSummary(elements) {
  const selectedMonth =
    (elements.reportMonth && elements.reportMonth.value) || getCurrentMonthKey();
  const selectedYear = Number(selectedMonth.slice(0, 4)) || new Date().getFullYear();

  const monthTransactions = transactions.filter((item) =>
    item.date.startsWith(selectedMonth)
  );
  const monthlyIncome = calculateTotalByType(monthTransactions, "income");
  const monthlyExpenses = calculateTotalByType(monthTransactions, "expense");
  const monthlyNet = monthlyIncome - monthlyExpenses;

  const { weeklyExpenses, yearlyExpenses } = calculatePeriodExpenses(
    transactions,
    selectedYear
  );

  if (elements.monthlyIncome) elements.monthlyIncome.textContent = formatCurrency(monthlyIncome);
  if (elements.monthlyExpenses) elements.monthlyExpenses.textContent = formatCurrency(monthlyExpenses);
  if (elements.monthlyNet) {
    elements.monthlyNet.textContent = formatCurrency(monthlyNet);
    elements.monthlyNet.classList.toggle("is-negative", monthlyNet < 0);
  }
  if (elements.monthlyCount) elements.monthlyCount.textContent = String(monthTransactions.length);
  if (elements.weeklyExpenses) elements.weeklyExpenses.textContent = formatCurrency(weeklyExpenses);
  if (elements.yearlyExpenses) elements.yearlyExpenses.textContent = formatCurrency(yearlyExpenses);
  if (elements.yearlyExpensesLabel) {
    elements.yearlyExpensesLabel.textContent = `Yearly Expenses (${selectedYear})`;
  }
}

/**
 * Renders or updates the Chart.js pie chart for category-wise expenses.
 * Gracefully handles empty data and offline Chart.js unavailability.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderCategoryPieChart(elements) {
  if (!elements.pieCanvas || !elements.pieEmpty) return;

  if (categoryPieChart) {
    categoryPieChart.destroy();
    categoryPieChart = null;
  }

  const { items, grandTotal } = calculateCategoryExpenses(transactions);
  const nonZeroItems = items.filter((item) => item.total > 0);

  if (grandTotal === 0 || nonZeroItems.length === 0) {
    elements.pieEmpty.textContent = "Add an expense transaction to view the category pie chart.";
    elements.pieEmpty.classList.remove("is-hidden");
    return;
  }

  if (typeof Chart === "undefined") {
    elements.pieEmpty.textContent = "Charts require Chart.js to load (check your internet connection).";
    elements.pieEmpty.classList.remove("is-hidden");
    return;
  }

  elements.pieEmpty.classList.add("is-hidden");

  categoryPieChart = new Chart(elements.pieCanvas, {
    type: "pie",
    data: {
      labels: nonZeroItems.map((item) => item.category),
      datasets: [
        {
          data: nonZeroItems.map((item) => item.total),
          backgroundColor: nonZeroItems.map((item) => CATEGORY_COLORS[item.category] || "#64748b"),
          borderColor: "#ffffff",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
        },
        tooltip: {
          callbacks: {
            label(context) {
              const value = Number(context.raw) || 0;
              const pct = grandTotal > 0 ? ((value / grandTotal) * 100).toFixed(1) : "0.0";
              return `${context.label}: ${formatCurrency(value)} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

/**
 * Renders or updates the Chart.js bar chart comparing monthly income vs expenses.
 * Gracefully handles empty data and offline Chart.js unavailability.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderMonthlyBarChart(elements) {
  if (!elements.barCanvas || !elements.barEmpty) return;

  if (monthlyBarChart) {
    monthlyBarChart.destroy();
    monthlyBarChart = null;
  }

  const monthlyData = calculateMonthlyTotals(transactions);

  if (monthlyData.length === 0) {
    elements.barEmpty.textContent = "Add transactions to compare monthly income and expenses.";
    elements.barEmpty.classList.remove("is-hidden");
    return;
  }

  if (typeof Chart === "undefined") {
    elements.barEmpty.textContent = "Charts require Chart.js to load (check your internet connection).";
    elements.barEmpty.classList.remove("is-hidden");
    return;
  }

  elements.barEmpty.classList.add("is-hidden");

  monthlyBarChart = new Chart(elements.barCanvas, {
    type: "bar",
    data: {
      labels: monthlyData.map((entry) => formatMonthLabel(entry.monthKey)),
      datasets: [
        {
          label: "Income",
          data: monthlyData.map((entry) => entry.income),
          backgroundColor: "#059669",
          borderRadius: 6,
        },
        {
          label: "Expenses",
          data: monthlyData.map((entry) => entry.expense),
          backgroundColor: "#dc2626",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback(value) {
              return formatCurrency(Number(value) || 0);
            },
          },
        },
      },
      plugins: {
        legend: {
          position: "bottom",
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.dataset.label}: ${formatCurrency(Number(context.raw) || 0)}`;
            },
          },
        },
      },
    },
  });
}

/**
 * Renders the savings goal progress section.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderSavingsGoal(elements) {
  const { target, saved, remaining, displayPercent, barPercent } =
    calculateSavingsProgress(savingsGoal);

  if (elements.goalTargetDisplay) elements.goalTargetDisplay.textContent = formatCurrency(target);
  if (elements.goalSavedDisplay) elements.goalSavedDisplay.textContent = formatCurrency(saved);
  if (elements.goalRemainingDisplay) elements.goalRemainingDisplay.textContent = formatCurrency(remaining);
  if (elements.goalProgressPercent) elements.goalProgressPercent.textContent = `${displayPercent}%`;

  if (elements.goalProgressFill) {
    elements.goalProgressFill.style.width = `${barPercent}%`;
  }
  if (elements.goalProgressbar) {
    elements.goalProgressbar.setAttribute("aria-valuenow", String(Math.round(barPercent)));
  }

  if (elements.goalStatusText) {
    elements.goalStatusText.classList.remove("is-complete");
    if (target === 0) {
      elements.goalStatusText.textContent = "Set a savings target to start tracking your progress.";
    } else if (saved >= target) {
      elements.goalStatusText.textContent = "Goal reached! Congratulations on meeting your savings target.";
      elements.goalStatusText.classList.add("is-complete");
    } else {
      elements.goalStatusText.textContent = `${formatCurrency(remaining)} remaining to reach your target.`;
    }
  }
}

/**
 * Re-renders the entire dashboard, table, categories, reports, charts, and savings goal.
 * @param {ReturnType<typeof getElements>} elements
 */
function renderDashboard(elements) {
  updateSummaryCards(elements);
  renderTransactions(elements);
  renderCategoryBreakdown(elements);
  renderReportsSummary(elements);
  renderCategoryPieChart(elements);
  renderMonthlyBarChart(elements);
  renderSavingsGoal(elements);
}

/* --------------------------------------------------------------------------
 * 8. Event Handlers & Existing Setup Helpers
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

  const duplicate = findDuplicateTransaction(result.data);
  if (duplicate) {
    const confirmDuplicate = window.confirm(
      `A matching transaction already exists:\n\n${duplicate.description} (${capitalize(duplicate.type)} - ${formatCurrency(duplicate.amount)} on ${formatDate(duplicate.date)})\n\nDo you still want to add it?`
    );
    if (!confirmDuplicate) {
      setFormFeedback(elements.feedback, "Duplicate transaction was not added.", "error");
      return;
    }
  }

  const saveResult = addTransaction(result.data);
  if (!saveResult.ok) {
    setFormFeedback(elements.feedback, saveResult.error, "error");
    return;
  }

  renderDashboard(elements);

  elements.form.reset();
  if (elements.dateInput) {
    elements.dateInput.value = getTodayISO();
  }

  setFormFeedback(
    elements.feedback,
    `${capitalize(result.data.type)} of ${formatCurrency(result.data.amount)} added and saved.`,
    "success"
  );
}

/**
 * Handles Delete button clicks via event delegation with user confirmation.
 * @param {MouseEvent} event
 * @param {ReturnType<typeof getElements>} elements
 */
function handleTableClick(event, elements) {
  const deleteBtn = event.target.closest("button[data-delete-id]");
  if (!deleteBtn) return;

  const id = Number(deleteBtn.dataset.deleteId);
  if (!Number.isInteger(id)) return;

  const targetTransaction = transactions.find((item) => item.id === id);
  if (!targetTransaction) return;

  const confirmMessage = [
    "Are you sure you want to delete this transaction?",
    "",
    `${targetTransaction.description} (${capitalize(targetTransaction.type)} - ${formatCurrency(targetTransaction.amount)})`,
    "",
    "This action cannot be undone.",
  ].join("\n");

  if (!window.confirm(confirmMessage)) return;

  const deleteResult = deleteTransaction(id);
  if (!deleteResult.ok) {
    setFormFeedback(elements.feedback, deleteResult.error, "error");
    return;
  }

  renderDashboard(elements);
  setFormFeedback(elements.feedback, "Transaction deleted.", "success");
}

/**
 * Wires up search, type, category, date-range, and clear filter controls.
 * @param {ReturnType<typeof getElements>} elements
 */
function setupFilterListeners(elements) {
  const applyFilters = () => {
    activeFilters.search = elements.filterSearch ? elements.filterSearch.value : "";
    activeFilters.type = elements.filterType ? elements.filterType.value : "all";
    activeFilters.category = elements.filterCategory ? elements.filterCategory.value : "all";
    activeFilters.dateFrom = elements.filterDateFrom ? elements.filterDateFrom.value : "";
    activeFilters.dateTo = elements.filterDateTo ? elements.filterDateTo.value : "";
    renderTransactions(elements);
  };

  [
    elements.filterSearch,
    elements.filterType,
    elements.filterCategory,
    elements.filterDateFrom,
    elements.filterDateTo,
  ].forEach((control) => {
    if (!control) return;
    const eventName = control.type === "search" ? "input" : "change";
    control.addEventListener(eventName, applyFilters);
  });

  if (elements.clearFiltersBtn) {
    elements.clearFiltersBtn.addEventListener("click", () => {
      activeFilters.search = "";
      activeFilters.type = "all";
      activeFilters.category = "all";
      activeFilters.dateFrom = "";
      activeFilters.dateTo = "";

      if (elements.filterSearch) elements.filterSearch.value = "";
      if (elements.filterType) elements.filterType.value = "all";
      if (elements.filterCategory) elements.filterCategory.value = "all";
      if (elements.filterDateFrom) elements.filterDateFrom.value = "";
      if (elements.filterDateTo) elements.filterDateTo.value = "";

      renderTransactions(elements);
    });
  }

  // Clicking a category breakdown card filters the transactions table directly
  if (elements.categoryBreakdown) {
    elements.categoryBreakdown.addEventListener("click", (event) => {
      const card = event.target.closest("button[data-category-filter]");
      if (!card) return;

      const selectedCategory = card.dataset.categoryFilter;
      activeFilters.category = selectedCategory;
      activeFilters.type = "expense";

      if (elements.filterCategory) elements.filterCategory.value = selectedCategory;
      if (elements.filterType) elements.filterType.value = "expense";

      renderTransactions(elements);

      const transactionsSection = document.getElementById("transactions");
      if (transactionsSection) {
        transactionsSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
}

/**
 * Wires up savings goal target, add-amount, and reset handlers.
 * @param {ReturnType<typeof getElements>} elements
 */
function setupSavingsGoalListeners(elements) {
  if (elements.savingsTargetForm) {
    elements.savingsTargetForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const target = Number(elements.goalTargetInput.value.trim());

      if (!Number.isFinite(target) || target <= 0) {
        setFormFeedback(elements.savingsFeedback, "Please enter a valid positive savings target.", "error");
        return;
      }

      const updatedGoal = { ...savingsGoal, target: Math.round(target * 100) / 100 };
      if (!saveSavingsGoal(updatedGoal)) {
        setFormFeedback(elements.savingsFeedback, "Could not save goal to browser storage.", "error");
        return;
      }

      savingsGoal = updatedGoal;
      renderSavingsGoal(elements);
      elements.savingsTargetForm.reset();
      setFormFeedback(elements.savingsFeedback, `Savings target set to ${formatCurrency(savingsGoal.target)}.`, "success");
    });
  }

  if (elements.savingsAddForm) {
    elements.savingsAddForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number(elements.goalAddInput.value.trim());

      if (!Number.isFinite(amount) || amount <= 0) {
        setFormFeedback(elements.savingsFeedback, "Please enter a valid positive saved amount.", "error");
        return;
      }

      const updatedGoal = {
        ...savingsGoal,
        saved: Math.round((savingsGoal.saved + amount) * 100) / 100,
      };
      if (!saveSavingsGoal(updatedGoal)) {
        setFormFeedback(elements.savingsFeedback, "Could not update saved amount in browser storage.", "error");
        return;
      }

      savingsGoal = updatedGoal;
      renderSavingsGoal(elements);
      elements.savingsAddForm.reset();
      setFormFeedback(elements.savingsFeedback, `Added ${formatCurrency(amount)} to your savings goal.`, "success");
    });
  }

  if (elements.goalResetBtn) {
    elements.goalResetBtn.addEventListener("click", () => {
      if (savingsGoal.target === 0 && savingsGoal.saved === 0) return;

      if (!window.confirm("Reset your savings target and saved amount to ₹0.00?")) {
        return;
      }

      const resetGoal = { target: 0, saved: 0 };
      if (!saveSavingsGoal(resetGoal)) {
        setFormFeedback(elements.savingsFeedback, "Could not reset savings goal in browser storage.", "error");
        return;
      }

      savingsGoal = resetGoal;
      renderSavingsGoal(elements);
      setFormFeedback(elements.savingsFeedback, "Savings goal reset.", "success");
    });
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

  // Load saved data from LocalStorage before any write occurs
  transactions = loadTransactions();
  nextTransactionId = getNextTransactionId(transactions);
  savingsGoal = loadSavingsGoal();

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

  if (elements.reportMonth) {
    elements.reportMonth.addEventListener("change", () => renderReportsSummary(elements));
  }

  setupFilterListeners(elements);
  setupSavingsGoalListeners(elements);

  console.info(`${APP_CONFIG.name} v${APP_CONFIG.version} (Phase ${APP_CONFIG.phase}) ready.`);
}

document.addEventListener("DOMContentLoaded", initApp);
