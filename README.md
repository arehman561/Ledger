<div align="center">

# Ledger

**Zero-login invoice & payment tracker for freelancers and small studios.**  
Runs entirely in your browser. Multi-currency, VAT/GST/EIN ready, A4 & US Letter PDFs.

<br />

![License](https://img.shields.io/badge/license-MIT-18181b?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-1f5e43?style=flat-square)
![Storage](https://img.shields.io/badge/storage-local--first-18181b?style=flat-square)
![Auth](https://img.shields.io/badge/login-none-1f5e43?style=flat-square)

<br />

[**Live Demo**](https://billpad.Ledger-apps.workers.dev/) · [**Report Bug**](https://github.com/arehman561/Ledger/issues) · [**Request Feature**](https://github.com/arehman561/Ledger/issues)

</div>

<br />

![Ledger preview](./docs/preview.png)

---

### Why I built this

Most invoicing tools force you into an account, lock basic features behind a monthly plan, or look cluttered the moment you print a PDF. Word and Excel templates break as soon as a client pays in two installments.

Ledger stays out of the way: open the page, write an invoice, export a clean PDF, and keep track of what's paid and what's still open — all stored locally on your device with JSON backup whenever you need it.

---

### What's inside

| Feature | Details |
| --- | --- |
| **Zero-login & local-first** | No sign-up, no server, no tracking. Data lives in your browser with versioned JSON export/import. |
| **Global currencies** | 20+ currencies via `Intl.NumberFormat` (USD, EUR, GBP, CAD, AUD, JPY, AED, INR, PKR, and more). Totals are grouped by currency — never blindly added together. |
| **3 editorial templates** | Switch between *Classic*, *Minimal*, and *Structured* layouts with 5 muted print-friendly accent inks. |
| **A4 & US Letter printing** | Dedicated `@media print` styling so your PDFs come out clean with proper page breaks and zero UI chrome. |
| **Partial payment tracking** | Log advance/milestone payments against any invoice. Balance due and status (`Draft`, `Sent`, `Partial`, `Paid`, `Overdue`) update automatically. |
| **Tax & compliance ready** | Optional VAT / GST / EIN / ABN fields, custom tax labels, PO numbers, and tax-exempt / reverse-charge notes. |
| **Global & local payment presets** | Bank (IBAN, SWIFT, Routing/ACH, Sort Code), Wise, PayPal, Stripe, Payoneer, Revolut, Zelle, Venmo, UPI, Interac, SEPA, plus regional mobile wallets. |
| **Workspace dark mode** | Dark or light editor UI while keeping the invoice sheet crisp white so preview matches print. |
| **Shareable summaries** | Copy a neat payment summary formatted for email, Slack, WhatsApp, or SMS in one click. |

---

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `N` | Create a new invoice |
| `Ctrl / ⌘ + K` | Quick search invoices & clients |
| `Ctrl / ⌘ + P` | Print / Save current invoice as PDF |

---

### Run locally

```bash
git clone https://github.com/arehman561/Ledger.git
cd Ledger
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

### Stack

- React, TypeScript, Vite, Tailwind CSS
- Lucide React (icons)
- Browser `localStorage` with schema migrations & JSON backup validation

---

### Roadmap

- [ ] Recurring invoice templates
- [ ] Optional CSV export for tax season
- [ ] Multi-language invoice labels (EN, DE, FR, ES, AR)
- [ ] Expense / billable hours scratchpad

---

### Privacy

Nothing leaves your browser. Clearing your browser storage will erase your local invoices, so use **Settings → Export JSON Backup** occasionally if you're using it for real client work.

---

### License

MIT — use it, fork it, tweak it for your own studio.
