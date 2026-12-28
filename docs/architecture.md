# Skavings architecture

## Overview

Skavings uses a split architecture:

- `back-end/` is a Laravel REST API.
- `front-end/` is a React single-page application.
- Both live in one Git repository and communicate over HTTP.

The frontend never talks to MySQL directly. All persistence goes through the Laravel API.

```
Browser (React + Vite)
        |
        |  Axios  ->  VITE_API_BASE_URL
        v
Laravel API  /api/v1
        |
        v
MariaDB / MySQL  (database: skavings)
```

## Current boundaries

The application currently includes:

- Laravel application bootstrap
- MySQL connection through environment variables
- Versioned API prefix `/api/v1`
- Public health-check endpoint
- Sanctum cookie-based SPA authentication
- React application shell with login, registration, and protected routes
- Accounts, categories, and income or expense transactions
- Dashboard overview with period filters, charts, account balances, and recent transactions
- Monthly expense-category budgets with calculated spending and remaining amounts
- Savings goals with contribution history and progress tracking
- Internal transfers between a user's own accounts

The following are out of scope until later milestones:

- Debt management
- Notifications
- AI assistance (`ai-agent/` remains empty)

## Backend

Laravel 12 is the API framework. Controllers stay thin. The health check lives in `HealthController` and uses Laravel's database connection rather than hardcoded credentials. Account balances are calculated by `AccountBalanceService`. Dashboard totals are aggregated by `DashboardService`. Budget spending is calculated by `BudgetService`. Savings progress is maintained by `SavingsGoalService`. Internal transfers are processed by `TransferService`. See [finance.md](finance.md), [dashboard.md](dashboard.md), [budgets.md](budgets.md), [savings.md](savings.md), and [transfers.md](transfers.md).

### API versioning

All application endpoints are mounted under `/api/v1`. Versioning from the first milestone keeps later auth and finance routes from breaking existing clients.

Current endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | Reports API and database availability |
| POST | `/api/v1/register` | Creates a user and starts a session |
| POST | `/api/v1/login` | Authenticates a user and starts a session |
| GET | `/api/v1/me` | Returns the authenticated user |
| POST | `/api/v1/logout` | Invalidates the authenticated session |
| GET/POST | `/api/v1/accounts` | List or create accounts |
| GET/PUT | `/api/v1/accounts/{account}` | View or update an account |
| PATCH | `/api/v1/accounts/{account}/archive` | Archive an account |
| GET/POST | `/api/v1/categories` | List or create categories |
| PUT | `/api/v1/categories/{category}` | Update a custom category |
| PATCH | `/api/v1/categories/{category}/archive` | Archive a custom category |
| GET/POST | `/api/v1/transactions` | List or create transactions |
| GET/PUT/DELETE | `/api/v1/transactions/{transaction}` | View, update, or delete a transaction |
| GET | `/api/v1/dashboard/overview` | Authenticated financial overview for a selected period |
| GET/POST | `/api/v1/budgets` | List or create monthly category budgets |
| GET | `/api/v1/budgets/overview` | Monthly budget totals and category progress |
| GET/PUT/DELETE | `/api/v1/budgets/{budget}` | View, update, or delete a budget |
| GET/POST | `/api/v1/savings-goals` | List or create savings goals |
| GET/PUT/DELETE | `/api/v1/savings-goals/{goal}` | View, update, or delete a savings goal |
| PATCH | `/api/v1/savings-goals/{goal}/reopen` | Reopen a completed savings goal |
| GET/POST | `/api/v1/savings-goals/{goal}/contributions` | List or add contributions |
| GET/DELETE | `/api/v1/savings-goals/{goal}/contributions/{contribution}` | View or delete a contribution |
| GET | `/api/v1/transfers/summary` | Transfer totals |
| GET/POST | `/api/v1/transfers` | List or create transfers |
| GET | `/api/v1/transfers/{transfer}` | View one transfer |
| POST | `/api/v1/transfers/{transfer}/reverse` | Reverse a completed transfer |

### Authentication

Laravel Sanctum authenticates the first-party SPA with session cookies and CSRF protection. See [authentication.md](authentication.md).

### Configuration

Database credentials, application URL, and the allowed frontend origin come from environment variables. `.env` is local-only. `.env.example` documents the required keys.

CORS reads the frontend origin from `FRONTEND_URL`.

## Frontend

The React app is a Vite + TypeScript SPA.

- React Router owns client-side routes, including guest and protected routes.
- A shared Axios instance reads `VITE_API_BASE_URL`, sends credentials, and handles CSRF.
- `AuthProvider` restores the session from `GET /api/v1/me`.
- `AppLayout` provides the authenticated shell: header, navigation, user name, and logout.
- The home page is the authenticated dashboard. It loads `GET /api/v1/dashboard/overview` and renders summary cards, Recharts visualizations, accounts, recent transactions, and a compact budget summary.
- Accounts, Categories, Transactions, Budgets, Savings, and Transfers pages handle listing, forms, filters, and archive, delete, or reverse confirmations.

Brand tokens:

| Token | Value |
| --- | --- |
| Primary | `#102B36` |
| Accent | `#36B887` |
| Background | `#F7F9F8` |
| Surface | `#FFFFFF` |
| Font | Inter |

## Local runtime

| Service | Default URL |
| --- | --- |
| Laravel API | `http://localhost:8000` |
| React app | `http://localhost:5173` |
| MySQL | `127.0.0.1:3306` |

On this workstation, Artisan and Composer must run with XAMPP PHP 8.2 because PATH PHP is 8.0.

## Design principles

- Keep backend and frontend independently runnable.
- Prefer Laravel and React conventions over custom frameworks.
- Add abstractions only when a real domain needs them.
- Do not commit secrets or `.env` files.
