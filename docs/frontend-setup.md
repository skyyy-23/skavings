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

With the backend running, open the frontend and confirm the health card reports that the API and database are connected.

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

`src/lib/api.ts` creates a shared Axios client. Its base URL comes from `VITE_API_BASE_URL`. The home page requests `GET /health`, which resolves to `/api/v1/health` on the Laravel server.

If the health card shows the API as unavailable:

1. Confirm `php artisan serve` is running.
2. Confirm `VITE_API_BASE_URL` matches the backend URL.
3. Confirm `FRONTEND_URL` in the backend `.env` is `http://localhost:5173`.
