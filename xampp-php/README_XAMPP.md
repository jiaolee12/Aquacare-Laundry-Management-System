# Running AquaCare on XAMPP (Apache + MySQL/MariaDB + PHP)

This folder contains the complete **PHP 8+ & MySQL/MariaDB** backend and SQL database schema so you can host AquaCare directly on **XAMPP** without needing Node.js in production.

## 1. Start XAMPP & Create the Database
1. Open the **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
3. Click **Import** and choose `xampp-php/database/aquacare_mysql.sql` (or download a live backup `.sql` directly inside AquaCare via **Reports -> Download MySQL (.sql)**).
4. Click **Import / Go** — this creates `aquacare_db` and all tables (`users`, `customers`, `orders`, `order_payments`, `inventory`, `expenses`, `notifications`, `shop_state_meta`).

## 2. Build & Run in XAMPP `htdocs`
1. Build the frontend once from the project root (in VS Code terminal):
   ```bash
   npm install
   npm run build
   ```
2. **Option A — Run directly from your project folder in `htdocs`** (e.g. `C:\xampp\htdocs\Source code\`):
   - After running `npm run build`, open `http://localhost/Source%20code/` (matching your folder name).
   - The root `index.php` and `.htaccess` automatically serve the built `dist/` frontend and route `api/*` to `xampp-php/api/`.
3. **Option B — Standalone `htdocs/aquacare/` folder** (or extract the **Download XAMPP Bundle** ZIP from AquaCare):
   - Copy `dist/*` -> `htdocs/aquacare/` (`index.html`, `assets/`, etc.)
   - Copy `xampp-php/*` -> `htdocs/aquacare/` (`api/`, `database/`, `.htaccess`)

Final structure inside `htdocs/aquacare/`:
```
aquacare/
  .htaccess
  index.html
  assets/
  api/
    .htaccess
    auth.php
    config.php
    index.php
  database/
    aquacare_mysql.sql
```

## 3. Configure Database Credentials (Optional)
Default settings in `api/config.php` match a standard fresh XAMPP install:
- Host: `127.0.0.1` (Port `3306`)
- Database: `aquacare_db`
- Username: `root`
- Password: *(empty)*

If your XAMPP MySQL `root` user has a password (recommended outside local testing), update `api/config.php` or set `DB_USER` / `DB_PASS` in Apache environment variables.

## 4. Open AquaCare
Visit `http://localhost/aquacare/` in your browser.
On first run, create your **Admin** account in the setup form — it is saved directly in MySQL (`aquacare_db.users`), along with all orders, partial payments, customers, expenses, inventory, and SMS notification logs.
