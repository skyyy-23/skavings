# Dashboard and financial overview

Phase 4 adds an authenticated dashboard. Totals, charts, account balances, and recent transactions come from the API. The frontend does not calculate authoritative financial figures.

The dashboard also shows a compact current-month budget summary. Account balances include transfer ledger entries. Income, expense, and cash-flow totals ignore transfers. Debt, notifications, forecasting, and AI insights remain out of scope.

## Endpoint

`GET /api/v1/dashboard/overview`

Requires a Sanctum session. Every query is scoped to the authenticated user. The client cannot supply a user ID.

### Query parameters

| Parameter | Purpose |
| --- | --- |
| `period` | `this_month` (default), `last_month`, `last_30_days`, `this_year`, or `custom` |
| `from` | Start date (`YYYY-MM-DD`). Required for a custom range. |
| `to` | End date (`YYYY-MM-DD`). Required for a custom range. Must be on or after `from`. |

Examples:

```
GET /api/v1/dashboard/overview
GET /api/v1/dashboard/overview?period=last_month
GET /api/v1/dashboard/overview?from=2026-12-01&to=2026-12-31
```

Invalid ranges return `422`. Guests receive `401`.

### Response

```json
{
  "data": {
    "total_balance": "1010.00",
    "total_income": "200.00",
    "total_expenses": "150.00",
    "net_cash_flow": "50.00",
    "period": {
      "preset": "this_month",
      "from": "2026-12-01",
      "to": "2026-12-31",
      "timezone": "Asia/Manila",
      "granularity": "day"
    },
    "income_expense_trend": [
      { "label": "2026-12-01", "income": "0.00", "expenses": "0.00" }
    ],
    "expense_breakdown": [
      {
        "category_id": 8,
        "name": "Food & Dining",
        "icon": null,
        "color": null,
        "amount": "150.00",
        "percentage": "100.00"
      }
    ],
    "accounts": [],
    "recent_transactions": []
  }
}
```

Monetary values are decimal strings.

## Calculation rules

- **Total balance** is the sum of current balances for every account the user owns, including archived accounts. It does not change when the reporting period changes.
- **Total income** and **total expenses** include only transactions whose `transaction_date` falls inside the selected period.
- **Net cash flow** is period income minus period expenses.
- Account current balance remains `opening balance + income - expenses`, calculated by `AccountBalanceService`.
- Transactions on archived accounts still count toward balances and period totals because they are historical records.
- Recent transactions are the latest 8 records, newest first. They are not limited to the selected period.

`DashboardService` uses database aggregation and `bcmath`. It does not store dashboard summaries in extra tables.

## Timezone and date boundaries

Users do not currently have a timezone setting. Dashboard period boundaries use `Asia/Manila`. Transaction dates are stored as dates, so the timezone mainly decides what “today”, “this month”, and “this year” mean.

Trend granularity is daily when the selected range is 62 days or fewer, otherwise monthly. Empty buckets are returned as `"0.00"` so charts can render a complete axis.

## Frontend

The authenticated home route `/` renders the dashboard. It shows:

1. Welcome message and selected period
2. Date filters
3. Four summary cards
4. Income vs. expenses chart
5. Expense category breakdown
6. Account overview with links to existing account pages
7. Recent transactions with a link to the full transactions list
8. Current-month budget summary with a link to the budgets page

Charts use Recharts and plot the API series. Loading, empty, and error states are handled on the page.
