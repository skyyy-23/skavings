# Budget management

Phase 5 adds monthly spending budgets for expense categories. Allocated limits are stored. Spent, remaining, and percentage used are calculated from existing expense transactions.

Budget rollover, notifications, forecasting, and AI recommendations remain out of scope. Savings goals are documented in [savings.md](savings.md). Transfers are documented in [transfers.md](transfers.md) and are excluded from budget spending.

## Storage

The `budgets` table stores:

- `user_id`
- `category_id`
- `amount` as `DECIMAL(15,2)`
- `month` (`1`–`12`)
- `year`
- timestamps

A user can have only one budget per category per month and year. Calculated spending is never stored as an authoritative value.

## Calculation rules

For each budget:

```
Amount Spent = sum of the user's expense transactions
               in the same category
               during the selected calendar month
Remaining Budget = Budget Amount - Amount Spent
Percentage Used = (Amount Spent / Budget Amount) × 100
```

- Income transactions are ignored.
- Other users' transactions are ignored.
- Percentage used is not capped at 100%.
- A negative remaining amount means the category is over budget.
- Month boundaries use `Asia/Manila`, matching the dashboard.
- Archived categories keep historical budgets. They cannot receive new budgets.

Display status is informational only:

| Percentage used | Status |
| --- | --- |
| Below 75% | `normal` |
| 75% to 99.99% | `warning` |
| 100% and above | `over_budget` |

## Endpoints

All routes require a Sanctum session. `user_id` from the client is ignored.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/budgets` | List the authenticated user's budgets. Optional `month` and `year` filters. |
| POST | `/api/v1/budgets` | Create a monthly category budget |
| GET | `/api/v1/budgets/overview` | Monthly totals and category progress. Defaults to the current month and year. |
| GET | `/api/v1/budgets/{budget}` | View one budget with calculated spending |
| PUT | `/api/v1/budgets/{budget}` | Update a budget amount, and optionally category, month, or year |
| DELETE | `/api/v1/budgets/{budget}` | Delete a budget |

`GET /api/v1/budgets/overview` is registered before `GET /api/v1/budgets/{budget}` so `overview` is not treated as an ID.

### Overview response

```json
{
  "data": {
    "month": 12,
    "year": 2026,
    "timezone": "Asia/Manila",
    "total_budget": "5000.00",
    "total_spent": "1250.00",
    "total_remaining": "3750.00",
    "categories_over_budget": 0,
    "percentage_used": "25.00",
    "budgets": [
      {
        "id": 1,
        "category_id": 1,
        "amount": "5000.00",
        "month": 12,
        "year": 2026,
        "spent": "1250.00",
        "remaining": "3750.00",
        "percentage_used": "25.00",
        "status": "normal",
        "category": {
          "id": 1,
          "name": "Food & Dining",
          "type": "expense",
          "icon": "utensils",
          "color": "#C24141",
          "is_active": true,
          "is_system": true
        }
      }
    ]
  }
}
```

Monetary values are decimal strings.

## Frontend

The authenticated `/budgets` page shows monthly summary cards, a month and year selector, category progress, and create, edit, and delete actions. The dashboard includes a compact current-month budget summary with a link to the full page.
