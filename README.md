# SpendWise

A dark-first neon-ledger dashboard for tracking income, spending, and monthly budgets.

## Features

- Add, edit, and delete income and expense transactions in an accessible centered modal.
- Review monthly balance, income, expenses, and savings rate with month-over-month changes.
- Explore spending categories, six-month cash flow, and daily spending charts in a bento dashboard.
- Search transactions, filter by type and category, and sort by date or amount.
- Set category budgets with glowing progress bars and 80% / 100% warning states.
- Export transactions as CSV, clear sample transactions, or reset local data.
- Choose INR, USD, EUR, or GBP; switch between neon-dark and cream-light themes.
- Start with realistic sample data and keep preferences and transactions in local storage.
- Use the glass top navigation on desktop and fixed bottom navigation on mobile.
- Use the responsive interface with keyboard-accessible dialogs and reduced-motion support.

## Tech stack

- HTML, CSS, and vanilla JavaScript (classic scripts; no build step or framework)
- Chart.js for charts
- Lucide icons and Space Grotesk, Inter, and JetBrains Mono fonts via CDN
- Browser `localStorage` for data and preferences

## Folder structure

```text
SpendWise/
├── assets/
│   ├── screenshot-dark.png
│   ├── screenshot-light.png
│   └── screenshot-mobile.png
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── charts.js
│   ├── data.js
│   ├── storage.js
│   └── ui.js
├── .gitignore
├── index.html
├── LICENSE
└── README.md
```

## How to run

Open `index.html` in a modern browser. No installation, server, or build tools are required. An internet connection is needed to load Chart.js, Lucide, and the web fonts; transaction data remains in that browser's local storage.

## Screenshots

### Light dashboard

![SpendWise dashboard in light mode](assets/screenshot-light.png)

### Dark dashboard

![SpendWise dashboard in dark mode](assets/screenshot-dark.png)

### Mobile dashboard

![SpendWise responsive mobile dashboard](assets/screenshot-mobile.png)

## Future improvements

- Recurring transactions and scheduled reminders
- Custom categories and additional account support
- Import transactions from bank CSV files
- Optional encrypted backup and cross-device sync

## Author

**Divya Mishra** · [GitHub: divyamishra123786-glitch](https://github.com/divyamishra123786-glitch)
