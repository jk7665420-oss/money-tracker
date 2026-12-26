"use strict";

/**
 * Money Tracker - Application Entry Point
 * Phase 1: Project planning and initial setup only.
 *
 * This file defines the app configuration and planned module blueprint,
 * then initializes minimal UI helpers to confirm the script is connected.
 * Feature logic will be added in future phases.
 */

const APP_CONFIG = {
  name: "Money Tracker",
  phase: 1,
  version: "0.1.0",
};

/**
 * Planned application modules.
 * Future phases will attach dedicated state and rendering handlers to each module.
 */
const PLANNED_MODULES = [
  {
    id: "dashboard",
    name: "Dashboard",
    status: "planned",
    targetPhase: 2,
    summary: "Summary cards for balance, income, expenses, and recent activity.",
  },
  {
    id: "income",
    name: "Income",
    status: "planned",
    targetPhase: 2,
    summary: "Add, edit, and view income entries.",
  },
  {
    id: "expenses",
    name: "Expenses",
    status: "planned",
    targetPhase: 2,
    summary: "Add, edit, and view expense entries.",
  },
  {
    id: "transactions",
    name: "Transactions",
    status: "planned",
    targetPhase: 3,
    summary: "Combined transaction list with search, filtering, and sorting.",
  },
  {
    id: "categories",
    name: "Categories",
    status: "planned",
    targetPhase: 3,
    summary: "Custom and default categories for organizing entries.",
  },
  {
    id: "reports",
    name: "Reports",
    status: "planned",
    targetPhase: 4,
    summary: "Monthly totals, category breakdowns, and spending summaries.",
  },
  {
    id: "savings",
    name: "Savings",
    status: "planned",
    targetPhase: 4,
    summary: "Savings goals and contribution progress tracking.",
  },
];

/**
 * Updates the footer copyright year to match the current year.
 */
function updateFooterYear() {
  const yearElement = document.getElementById("current-year");
  if (!yearElement) return;

  yearElement.textContent = String(new Date().getFullYear());
}

/**
 * Highlights the active navigation link when a user clicks a module link.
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
  updateFooterYear();
  setupNavigationHighlight();

  console.info(
    `${APP_CONFIG.name} v${APP_CONFIG.version} (Phase ${APP_CONFIG.phase}) initialized with ${PLANNED_MODULES.length} planned modules.`
  );
}

document.addEventListener("DOMContentLoaded", initApp);
