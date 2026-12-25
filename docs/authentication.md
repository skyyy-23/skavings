# Authentication

Skavings uses Laravel Sanctum cookie-based SPA authentication. The React app never stores access tokens in `localStorage` or `sessionStorage`.

## Flow

1. The SPA calls `GET /sanctum/csrf-cookie` on the backend origin.
2. Laravel sets the `XSRF-TOKEN` cookie and starts a session.
3. Register or login sends credentials with `withCredentials` and the `X-XSRF-TOKEN` header.
4. Laravel regenerates the session and authenticates the user.
5. Later API calls send the session cookie automatically.
6. On refresh, the SPA calls `GET /api/v1/me` to restore the session.
7. Logout invalidates the session and regenerates the CSRF token.

```
React (localhost:5173)
  -> GET  http://localhost:8000/sanctum/csrf-cookie
  -> POST http://localhost:8000/api/v1/login
  -> GET  http://localhost:8000/api/v1/me
```

Use the same hostname for the frontend and API. `localhost` and `127.0.0.1` are different cookie hosts.

## Endpoints

| Method | Path | Auth | Success |
| --- | --- | --- | --- |
| GET | `/sanctum/csrf-cookie` | Public | `204` |
| POST | `/api/v1/register` | Public | `201` + user |
| POST | `/api/v1/login` | Public | `200` + user |
| GET | `/api/v1/me` | Session | `200` + user |
| POST | `/api/v1/logout` | Session | `200` |
| GET | `/api/v1/health` | Public | `200` |

### Register

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

### Login

```json
{
  "email": "ada@example.com",
  "password": "password123"
}
```

### User response

```json
{
  "data": {
    "id": 1,
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "created_at": "2026-12-23T08:00:00.000000Z"
  }
}
```

Passwords are hashed and never returned. Unauthenticated access to `/me` or `/logout` returns `401`. Invalid credentials and duplicate emails return `422`.

## Environment

Backend:

```
FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173
SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173
SESSION_DOMAIN=null
SESSION_SECURE_COOKIE=false
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax
```

Frontend:

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_BACKEND_URL=http://localhost:8000
```

In production, serve both apps over HTTPS and set `SESSION_SECURE_COOKIE=true`.

## Frontend routes

| Path | Access |
| --- | --- |
| `/login` | Guests only |
| `/register` | Guests only |
| `/` | Authenticated users only |
