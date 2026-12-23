# Skavings

Skavings is a personal finance management application. This repository currently contains the Phase 1 project foundation: a Laravel REST API, a React frontend shell, and local MySQL connectivity.

Authentication, accounts, transactions, budgets, savings goals, analytics, notifications, debt management, and AI assistance are planned for later milestones.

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

**Backend:** Laravel 12, PHP 8.2, MariaDB/MySQL, Laravel Sanctum (installed, unused until the authentication milestone), REST API under `/api/v1`

**Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Axios, Lucide React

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

## Documentation

- [Architecture](docs/architecture.md)
- [Backend setup](docs/backend-setup.md)
- [Frontend setup](docs/frontend-setup.md)

## Current scope

Phase 1 delivers a working Laravel API, a working React shell, a MySQL connection, a health-check endpoint, and frontend-to-backend communication. Later product features are intentionally not implemented yet.
