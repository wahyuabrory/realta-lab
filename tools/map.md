# Connections: how Realta works together

Read this page first for a question about modules, departments, or "what happens after this". Each program note has its own "Connections" part with the same links.

This map comes from the official program descriptions. The order between departments is our reading (inference). Rights and approvals in your hotel can be different.

## The hotel in one picture

```mermaid
flowchart LR
  SM[Sales and Marketing] -->|company, group| HT[Front Office]
  SM -->|event| BQ[Banquet]
  HK[Housekeeping] -->|clean room| HT
  PS[Point of Sales] -->|bill to room| HT
  HT -->|folios| NA[Night Audit]
  PS -->|bills of the day| NA
  BQ -->|event folios| NA
  NA -->|revenue| IA[Income Audit]
  IA -->|revenue journal| GL[General Ledger]
  IA -->|City Ledger debt| AR[Accounts Receivable]
  AR -->|customer pays| CB[Cash and Bank]
  RC[Recipe Costing] -->|a sale cuts stock| IC[Inventory]
  IC -->|no stock| PJ[Purchasing]
  PJ -->|goods| IC
  PJ -->|invoice| AP[Accounts Payable]
  AP -->|pay supplier| CB
  PJ -->|new asset| FA[Fixed Asset]
  IC -->|journals| GL
  AP -->|journals| GL
  CB -->|journals| GL
  FA -->|depreciation| GL
```

Two modules serve all others: [[00 GS index|General Setup]] (approvals, products, suppliers, accounts) and [[00 SA index|System Administrator]] (users, menus, locks).

## Departments

| Department | Modules | Work |
|---|---|---|
{{DEPARTMENTS}}

## How to read a program note

- **Before** and **Next**: the order of the work.
- **Uses the setup of**: if a choice is empty or wrong in the program, look there.
- **To correct or cancel**: the program that repairs a mistake.
- **See the result in**: the reports and inquiries.

## What one module gives to another

{{LINKS}}
