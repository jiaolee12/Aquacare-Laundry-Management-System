# AquaCare — Laundry Management System

AquaCare is a web-based laundry shop management, point-of-sale (POS), and multi-stage FIFO queue simulation system designed for daily counter and back-room operations. It supports English, Tagalog, and Bisaya (Cebuano), Light/Night mode, Philippine Time (`Asia/Manila`) reporting, and flexible deployment across Node.js/SQLite, XAMPP (Apache + PHP + MySQL/MariaDB), or static hosting.

## Key Features

- **Multi-Stage FIFO Queue Simulation**: Manages **3 Washers**, **3 Dryers**, and **2 Ironing Stations** using separate first-in, first-out (`OrderQueue`) lines with configurable simulation speed (`1×`, `5×`, `15×`, `60×`), pause, and manual order holds.
- **POS & Order Management**: Supports walk-in and pickup/delivery orders, billing by weight (`kg`) or item count, six service packages, optional add-ons, multi-bag generation, printable claim tickets, Code-39 barcodes, and QR bag tags (`AC-YYYY-00001`).
- **Payments & Release Guard**: Accepts Cash, Card, and E-Wallet with full or partial/installment payment tracking (`order_payments`) and blocks releasing an order until the balance due reaches `₱0.00`.
- **Inventory & Supply Tracking**: Automatically deducts detergent (`ml`), fabric softener (`ml`), and laundry bags (`pcs`) on order intake with low-stock threshold alerts and restock logging.
- **Deliveries & Dispatch**: Tracks pickup/delivery schedules, addresses, assigned riders, and dispatch status (`SCHEDULED` → `EN_ROUTE` → `DELIVERED`).
- **SMS Notifications**: Provides templates for ready-for-pickup, reminder, and delivery updates with optional **Semaphore** or **Twilio** gateway integration, native phone SMS links, and full notification logs.
- **Expenses & Analytics**: Logs expenses (`UTILITIES`, `SUPPLIES`, `WAGES`, `OTHER`), calculates revenue vs. expenses and net profit normalized to `Asia/Manila` (PHT), and exports CSV reports, JSON backups, and MySQL `.sql` dumps.
- **Editable Price List**: Allows Admin users to update service rates per kg and flat add-on prices directly in the UI.
- **User Accounts & Recovery**: Role-based access control (`Admin` and `Staff`) with salted password hashing, expiring signed tokens, lockout throttling, first-run inline Admin setup, and an Owner Recovery Code reset flow.
- **Multilingual UI**: Full interface localization in **English**, **Tagalog**, and **Bisaya**, plus persistent **Light / Night** mode.

## Default Service Rates

| Service Package | Default Rate (`₱/kg`) | Processing Stages |
| --- | :---: | --- |
| Wash Only | `₱40.00` | `WASH` |
| Dry Only | `₱30.00` | `DRY` |
| Iron Only | `₱25.00` | `IRON` |
| Wash & Dry | `₱60.00` | `WASH → DRY` |
| Wash, Dry & Iron | `₱85.00` | `WASH → DRY → IRON` |
| Full Service (Perks) | `₱110.00` | `WASH → DRY → IRON` |

*Optional flat add-ons:* Softener (`₱25`), Extra Rinse (`₱30`), Scent Booster (`₱35`), Stain Treatment (`₱50`). All rates can be adjusted from the **Price List** tab.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, `qrcode.react`
- **Backend Option A (Node.js)**: Express + built-in SQLite (`node:sqlite` with WAL mode)
- **Backend Option B (XAMPP)**: PHP 8+ (PDO MySQL/MariaDB) + Apache `.htaccess`
- **Backend Option C (Static)**: Browser `localStorage` fallback for static deployments (e.g., Vercel)

## Getting Started

### Option 1: Node.js & SQLite (Recommended for Local Dev)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional: copy `.env.example` to `.env` and configure any optional values (`ADMIN_PASSCODE`, SMS gateway keys).
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser and complete the first-run **Admin** setup form (and set an optional **Owner Recovery Code**).

To build and verify the production bundle:
```bash
npm run build
npm run lint
```

### Option 2: XAMPP (Apache + PHP + MySQL/MariaDB)

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) and import `xampp-php/database/aquacare_mysql.sql` to create `aquacare_db`.
3. Build the frontend bundle from the project root:
   ```bash
   npm install
   npm run build
   ```
4. Place the built files inside `htdocs`:
   - **Direct folder hosting**: Open `http://localhost/<your-folder-name>/` — the root `index.php` and `.htaccess` serve `dist/` and route `api/*` to `xampp-php/api/`.
   - **Standalone folder**: Copy `dist/*` and `xampp-php/*` into `C:\xampp\htdocs\aquacare\` and open `http://localhost/aquacare/`.

See `xampp-php/README_XAMPP.md` for database credential configuration details.

### Option 3: Static Deployment (Vercel)

```bash
npm run build
```

Deploy the project with `vercel.json` included. When no server API is detected, `src/engine/apiClient.ts` automatically falls back to browser storage so the full workflow remains usable offline, with MySQL `.sql` export available for migrating data later.

## Environment Variables
<img width="1920" height="1080" alt="Screenshot 2026-12-20 182632" src="https://github.com/user-attachments/assets/2c7c7142-49c8-4ff9-8717-508bd1f91c0e" />
<img width="1920" height="1080" alt="Screenshot 2026-12-20 182622" src="https://github.com/user-attachments/assets/c57f16b2-9dc1-46bc-8111-1a4cc4d1f82a" />


Copy `.env.example` to `.env` if needed:

| Variable | Description |
| --- | --- |
| `ADMIN_PASSCODE` | Optional fixed passcode for the `admin` account (leave blank to use first-run inline setup). |
| `SEMAPHORE_API_KEY` | Optional Semaphore API key for live SMS sending. |
| `SEMAPHORE_SENDER_NAME` | Optional approved Semaphore sender name. |
| `TWILIO_ACCOUNT_SID` | Optional Twilio Account SID for live SMS sending. |
| `TWILIO_AUTH_TOKEN` | Optional Twilio Auth Token. |
| `TWILIO_FROM_NUMBER` | Optional Twilio sender phone number. |

## Project Structure

```text
.
├── index.html                 # App HTML entry point
├── index.php                  # Root XAMPP launcher serving dist/
├── server.ts                  # Express + SQLite backend server
├── vercel.json                # Static SPA rewrite rules
├── vite.config.ts             # Vite build & chunk configuration
├── src/
│   ├── App.tsx                # Main application shell & simulation loop
│   ├── components/            # Pages, modals, POS, tags, reports & UI controls
│   ├── engine/
│   │   ├── shopEngine.ts      # Queue scheduling, pricing, inventory & PHT helpers
│   │   └── apiClient.ts       # Auto-routing API client (Node / PHP / local fallback)
│   └── i18n/
│       └── translations.ts    # English, Tagalog, and Bisaya dictionaries
└── xampp-php/
    ├── api/                   # PHP 8+ REST API & authentication helpers
    ├── database/              # MySQL / MariaDB schema (aquacare_mysql.sql)
    └── README_XAMPP.md        # Detailed XAMPP setup instructions
```

## License

Intended for shop operations, study, and local deployment.
