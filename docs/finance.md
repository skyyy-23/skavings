# Core financial management

Phase 3 adds accounts, categories, and income or expense transactions. Phase 4 adds the dashboard overview documented in [dashboard.md](dashboard.md). Phase 5 adds monthly budgets documented in [budgets.md](budgets.md). Phase 6 adds savings goals documented in [savings.md](savings.md). Phase 7 adds internal transfers documented in [transfers.md](transfers.md). Debt, notifications, and AI remain out of scope.

## Balance rule

Current balance is calculated. It is never stored as an editable source of truth.

```
Current Balance = Opening Balance + Total Income + Transfer In - Total Expenses - Transfer Out
```

`AccountBalanceService` performs this calculation with decimal arithmetic. Negative balances are allowed. Amounts must still be greater than zero.

Money uses `DECIMAL(15,2)`. API responses return amounts as strings such as `"150.50"`.

## Ownership and archive rules

- Every account and transaction belongs to the authenticated user.
- `user_id` from the client is ignored.
- Users cannot read or change another user's accounts, custom categories, or transactions.
- System categories have `user_id = null` and cannot be updated or archived by ordinary users.
- Archived accounts remain readable and keep historical transactions.
- New transactions cannot be posted to archived accounts.
- Archived custom categories remain on historical transactions and cannot be used for new ones.
- Existing transactions on archived accounts may still be viewed, corrected, or deleted.

## Endpoints

All routes below require a Sanctum session.

### Accounts

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/accounts` | List active accounts. Add `?include_archived=1` to include archived accounts. |
| POST | `/api/v1/accounts` | Create an account |
| GET | `/api/v1/accounts/{account}` | View one account, including `current_balance` |
| PUT | `/api/v1/accounts/{account}` | Update account details |
| PATCH | `/api/v1/accounts/{account}/archive` | Archive an account |

Account types: `cash`, `bank`, `ewallet`, `other`. Currency defaults to `PHP`.

### Categories

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/categories` | List system and custom categories. Filter with `?type=income` or `?type=expense`. |
| POST | `/api/v1/categories` | Create a custom category |
| PUT | `/api/v1/categories/{category}` | Update a custom category |
| PATCH | `/api/v1/categories/{category}/archive` | Archive a custom category |

Default categories are seeded globally by `CategorySeeder`. New users see those system categories immediately.

### Transactions

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/transactions` | Paginated list with filters |
| POST | `/api/v1/transactions` | Create an income or expense |
| GET | `/api/v1/transactions/{transaction}` | View one transaction |
| PUT | `/api/v1/transactions/{transaction}` | Update a transaction |
| DELETE | `/api/v1/transactions/{transaction}` | Delete a transaction |

List filters: `type`, `account_id`, `category_id`, `date_from`, `date_to`, `search`, `sort=asc|desc`, `page`, `per_page`.

Create or update validation:

- `amount` must be greater than zero
- category type must match transaction type
- account must belong to the authenticated user
- category must be a system category or belong to the authenticated user

Writes that change transactions run inside a database transaction and lock the related account row.

## Local setup

After pulling Phase 3, migrate and seed default categories:

```powershell
cd back-end
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan migrate --seed
```
