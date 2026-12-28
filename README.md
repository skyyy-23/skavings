# Skavings

Skavings is a personal finance management application. The current milestone includes the project foundation, cookie-based authentication, core financial management, a dashboard overview, monthly budget management, savings goals, and internal transfers.

Notifications, debt management, and AI assistance are planned for later milestones.

## Repository layout

```
Skavings/
  back-end/     Laravel 12 REST API
  front-end/    React + TypeScript + Vite client
  ai-agent/     Reserved for a later AI milestone
  docs/         Architecture and setup documentation
  README.md
```

The backend and frontend are separate applications that share one Git repository.

## Stack

**Backend:** Laravel 12, PHP 8.2, MariaDB/MySQL, Laravel Sanctum SPA authentication, REST API under `/api/v1`, accounts, categories, transactions, budgets, savings goals, and transfers

**Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Axios, React Hook Form, Zod, Lucide React, Recharts

## Prerequisites

- XAMPP with PHP 8.2 and MariaDB/MySQL
- Composer
- Node.js 20+ and npm

On this machine, the default `php` on PATH is PHP 8.0 and cannot run Laravel 12. Use XAMPP PHP 8.2 and its `php.ini`:

```powershell
C:\xampp\php\php.exe -c C:\xampp\php\php.ini
```

`PHPRC` is set to `C:\php80`, so XAMPP PHP must be started with `-c C:\xampp\php\php.ini` or it will load the wrong configuration.

## Quick start

1. Start MySQL from the XAMPP Control Panel.
2. Create the database and configure environment files as described in the setup docs.
3. Run the API:

```powershell
cd back-end
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan migrate --seed
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan serve
```

4. Run the frontend:

```powershell
cd front-end
npm install
npm run dev
```

- API: [http://localhost:8000](http://localhost:8000)
- Health check: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)
- Frontend: [http://localhost:5173](http://localhost:5173)

Use `localhost` for both apps so Sanctum session cookies are shared across ports.

## Documentation

- [Architecture](docs/architecture.md)
- [Authentication](docs/authentication.md)
- [Finance](docs/finance.md)
- [Dashboard](docs/dashboard.md)
- [Budgets](docs/budgets.md)
- [Savings goals](docs/savings.md)
- [Transfers](docs/transfers.md)
- [Backend setup](docs/backend-setup.md)
- [Frontend setup](docs/frontend-setup.md)

## Current scope

Phase 7 delivers internal transfers. External bank or wallet integrations and later product features are intentionally not implemented yet.
