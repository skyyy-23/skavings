# Backend setup

## Requirements

- PHP 8.2 or later (Laravel 12). PHP 8.3+ is required only if the project later upgrades to Laravel 13.
- Composer
- MariaDB or MySQL
- PHP extensions: `curl`, `fileinfo`, `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`

This machine's PATH `php` is 8.0. Use XAMPP PHP 8.2 for every Composer and Artisan command:

```powershell
C:\xampp\php\php.exe -c C:\xampp\php\php.ini
```

The `-c` flag is required because `PHPRC` points at `C:\php80`.

## 1. Create the database

Start MySQL from XAMPP, then create an empty database:

```sql
CREATE DATABASE skavings CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Example with the XAMPP client:

```powershell
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS skavings CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

## 2. Environment file

From `back-end/`:

```powershell
copy .env.example .env
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan key:generate
```

Set the database values in `.env`. Local XAMPP defaults are typically:

```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=skavings
DB_USERNAME=root
DB_PASSWORD=
```

Also confirm:

```
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173
```

Never commit `.env`.

## 3. Install dependencies and migrate

```powershell
cd back-end
C:\xampp\php\php.exe -c C:\xampp\php\php.ini C:\composer\composer.phar install
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan migrate --seed
```

If Composer is already on PATH and bound to PHP 8.2, `composer install` is equivalent. On this machine, invoke Composer through XAMPP PHP.

## 4. Run the API

```powershell
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan serve
```

The API listens on [http://localhost:8000](http://localhost:8000).

## 5. Verify

```powershell
C:\xampp\php\php.exe -c C:\xampp\php\php.ini artisan --version
Invoke-RestMethod http://localhost:8000/api/v1/health
```

A healthy response looks like:

```json
{
  "status": "ok",
  "service": "skavings-api",
  "database": "connected",
  "timestamp": "2026-12-23T07:00:00+00:00"
}
```

If MySQL is unreachable, the endpoint returns HTTP 503 and `"database": "unavailable"`.

## Environment variables

See `back-end/.env.example`. Important keys:

| Variable | Purpose |
| --- | --- |
| `APP_KEY` | Laravel encryption key |
| `APP_URL` | Backend base URL |
| `FRONTEND_URL` | Allowed CORS origin for the React app |
| `SANCTUM_STATEFUL_DOMAINS` | Frontend hosts that receive SPA session cookies |
| `SESSION_SECURE_COOKIE` | `false` locally, `true` in HTTPS production |
| `DB_*` | MySQL connection settings |

## Sanctum

Sanctum SPA authentication is enabled. See [authentication.md](authentication.md) for the cookie/CSRF flow and endpoint list.
