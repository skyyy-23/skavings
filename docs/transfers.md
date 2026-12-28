# Transfers

Phase 7 adds internal transfers between a user's own accounts. Transfers move money inside Skavings. They do not connect to GCash, GoTyme, banks, or any other external provider.

## Balance rule

Account balances stay calculated. They are never stored as an editable source of truth.

```
Current Balance = Opening Balance
                + Income
                + Transfer In
                - Expenses
                - Transfer Out
```

A completed transfer writes two ledger entries on the existing `transactions` table:

- `transfer_out` on the source account
- `transfer_in` on the destination account

Both entries share the same `transfer_id`. Amounts stay positive. Income, expense, dashboard cash-flow, and budget spending queries continue to filter `income` and `expense` only.

Money uses `DECIMAL(15,2)` and decimal arithmetic.

## Rules

- Source and destination accounts must belong to the authenticated user and must be different.
- Both accounts must be active and use the same currency.
- The amount must be greater than zero.
- The source account must have enough available balance. Ordinary expenses may still leave a negative balance, but transfers cannot overdraw an account.
- Archived accounts cannot send or receive transfers.
- Transfer ledger entries cannot be edited or deleted. Reverse the transfer instead.
- Reversal writes compensating ledger entries and keeps the original transfer and ledger rows.
- A transfer can be reversed only once, and only while the destination account still holds the transferred amount.
- An optional savings goal can be linked. The transfer then records a matching savings contribution in the same database transaction.
- Transfer-linked contributions cannot be deleted from the savings page. Reverse the transfer instead.
- Reversing a linked transfer marks the contribution as reversed and recalculates goal progress.
- `idempotency_key` is unique per user. Retrying the same key returns the original transfer.

## Endpoints

All routes require a Sanctum session.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/transfers/summary` | Transfer totals |
| GET | `/api/v1/transfers` | Paginated transfer history |
| POST | `/api/v1/transfers` | Create a transfer |
| GET | `/api/v1/transfers/{transfer}` | View one transfer and its ledger entries |
| POST | `/api/v1/transfers/{transfer}/reverse` | Reverse a completed transfer |

List filters: `from_account_id`, `to_account_id`, `start_date`, `end_date`, `status`, `search`, `page`, `per_page`.

## Frontend

`/transfers` shows summary cards, filters, and history. `/transfers/new` collects the transfer and asks for confirmation before the API call. `/transfers/:id` shows ledger entries and a reverse action.
