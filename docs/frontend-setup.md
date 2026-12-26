# Frontend setup

## Requirements

- Node.js 20 or later
- npm
- The Laravel API running at `http://localhost:8000`

## 1. Environment file

From `front-end/`:

```powershell
copy .env.example .env
```

`.env.example` contains:

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_BACKEND_URL=http://localhost:8000
```

Vite exposes only variables prefixed with `VITE_`. Restart the dev server after changing `.env`.

Never commit `.env`.

## 2. Install and run

```powershell
cd front-end
npm install
npm run dev
```

The app listens on [http://localhost:5173](http://localhost:5173).

## 3. Verify

With the backend running, open [http://localhost:5173/register](http://localhost:5173/register), create a login, then add a financial account and an income or expense transaction. Confirm the dashboard totals, charts, recent transactions, and budget summary update, then log out. Use `localhost` for both apps so session cookies are shared.

Useful checks:

```powershell
npm run lint
npm run build
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and produce a production build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

## API communication

`src/lib/api.ts` creates a shared Axios client. Its base URL comes from `VITE_API_BASE_URL`. CSRF cookies are requested from `VITE_BACKEND_URL`. The client sends credentials and does not store auth tokens in web storage.

If authentication fails:

1. Confirm `php artisan serve` is running.
2. Confirm the frontend and API both use `localhost`, not a mix of `localhost` and `127.0.0.1`.
3. Confirm `VITE_API_BASE_URL` and `VITE_BACKEND_URL` match the backend URL.
4. Confirm `FRONTEND_URL` and `SANCTUM_STATEFUL_DOMAINS` include the Vite origin.
