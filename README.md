# Money Tracker

A clean, responsive personal finance management web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. Track income and expenses in Indian Rupees (`₹`), analyze spending with interactive charts, filter your transaction history, and monitor savings goals—all stored locally in your browser with zero backend required.

## Live Demo

> Replace with your GitHub Pages URL after publishing:
> `https://<your-username>.github.io/<repository-name>/`

## Features

- **Dashboard Summary Cards** — Live **Total Balance**, **Total Income**, **Total Expenses**, and **Total Savings** calculated dynamically in Indian Rupees (`₹`). Negative balances are highlighted clearly in red.
- **Add & Delete Transactions** — Validated Income and Expense form with required-field checks, positive amount validation, duplicate entry confirmation, and delete confirmation.
- **Search & Multi-Filter History** — Search by description and filter by transaction type, category (`Food`, `Travel`, `Shopping`, `Education`, `Personal`, `Other`), or date range without altering stored records.
- **Category-wise Expense Breakdown** — Visual cards showing total spending, transaction count, and percentage share per category. Click any card to filter the transaction table.
- **Financial Reports** — Selectable **Monthly Summary** (Income, Expenses, Net, Entries) plus **Weekly (Last 7 Days)** and **Yearly** expense summaries.
- **Interactive Charts (Chart.js)** — Category-wise expenses **Pie Chart** and monthly income vs. expenses **Bar Chart** that update automatically whenever transactions change, with graceful empty and offline states.
- **Savings Goal Tracker** — Set a target amount, add saved contributions, and track remaining amount and progress percentage with an animated progress bar.
- **LocalStorage Persistence** — Transactions and savings goals persist across browser refreshes using `JSON.stringify()` and `JSON.parse()` with corruption-safe validation.
- **Responsive Design** — Modern light dashboard with a dark navy sidebar on desktop, reflowing cleanly for tablets and mobile screens (horizontal scrollable pill nav on small viewports).

## Technologies Used

- **HTML5** — Semantic markup and accessible forms/tables
- **CSS3** — Custom properties (design tokens), Flexbox, CSS Grid, inline SVG icons, responsive media queries
- **Vanilla JavaScript (ES6+)** — DOM manipulation, validation, calculations, filtering, and `localStorage`
- **[Chart.js](https://www.chartjs.org/) (`4.4.7`)** — Loaded via jsDelivr CDN for interactive pie and bar charts

## Project Folder Structure

```text
money-tracker/
├── index.html     # Semantic HTML5 layout, forms, tables, report & goal sections
├── style.css      # Modern design system, dark navy sidebar & responsive styles
├── script.js      # Validation, calculations, filters, charts & LocalStorage logic
├── .gitignore     # Excludes OS, editor, log, and environment files from Git
└── README.md      # Project documentation and deployment guide
```

## Privacy & Security

- All data is stored **only in your browser's `localStorage`** on your device.
- No backend server, database, accounts, passwords, or API keys are used.
- Do not commit real personal financial exports or private credentials to a public GitHub repository.

## Run Locally (No Server Required)

Money Tracker works directly from disk with no build step or local development server:

1. Download or clone this repository.
2. Open the project folder and double-click **`index.html`** to launch it in your browser.
3. *(Optional)* Use the **Live Server** extension in VS Code if you prefer automatic reloads while editing.

> **Note:** An internet connection is only needed to load Chart.js from the CDN for the pie and bar charts. All forms, tables, filters, summaries, and savings goals work offline.

## GitHub Repository Setup

If this folder is not yet connected to a GitHub repository:

1. Create a new empty repository on [GitHub](https://github.com/new) (for example, `money-tracker`). Do not add a README or `.gitignore` on GitHub since you already have them locally.
2. Open a terminal in the project folder and run:

```bash
git init
git add .
git commit -m "Initial release: Money Tracker v1.0"
git branch -M main
git remote add origin https://github.com/<your-username>/<repository-name>.git
git push -u origin main
```

## Publish with GitHub Pages

1. Open your repository on GitHub and go to **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait 1–2 minutes for GitHub Pages to build and publish your site.
5. Refresh the **Pages** settings page to see your live URL:
   `https://<your-username>.github.io/<repository-name>/`

## Testing the Deployed Website

After GitHub Pages publishes the site, open the live URL and verify:

- [ ] Page loads cleanly with styling, sidebar icons, and no console errors (`F12` → **Console**).
- [ ] Chart.js loads over HTTPS (`F12` → **Network** → `chart.umd.min.js` returns `200`).
- [ ] Adding an Income and an Expense updates summary cards, category cards, reports, and both charts.
- [ ] Refreshing the page preserves both transactions and the savings goal in `localStorage`.
- [ ] Search, type, category, and date filters work, and **Clear Filters** restores all rows.
- [ ] Duplicate and delete confirmation dialogs work properly.
- [ ] Layout renders cleanly on desktop, tablet, and mobile viewports.

## License

This project is open source and free to use for personal and educational purposes.
