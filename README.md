# LabAssist — Smart Laboratory Equipment Management System

LabAssist is a modern, enterprise-style web application for educational institutions to manage laboratory equipment inventory, RFID-ready equipment issuing, partial/complete returns, overdue tracking, and full transaction audit history.

## Features

- **Dashboard:** Live summary of total equipment types, total stock, available units, issued units, pending returns, overdue alerts, availability overview, and recent transactions.
- **Equipment Inventory:** Pre-loaded with 10 laboratory items, unique Equipment IDs, RFID Tag UIDs, add/edit forms, `+`/`-` stock adjustments (with negative-stock protection), search, and availability filtering.
- **Issue Equipment:** Validated issue form with student details, quantity limits, due date validation, issue confirmation, and RFID simulation.
- **Return Equipment:** Track active issued items and record partial or complete returns without exceeding remaining quantities.
- **Pending & Overdue Returns:** Automatic overdue detection based on due dates with clear highlighting and status filtering (`Pending`, `Due Today`, `Overdue`, `Partially Returned`, `Returned`).
- **Transaction History:** Full chronological log of additions, stock changes, issues, and returns with search, filters, and CSV export.
- **Supabase Ready + Demo Mode:** Works immediately in local browser Demo Mode and connects seamlessly to Supabase PostgreSQL via `supabase/schema.sql`.
- **RFID & ESP32 Simulation:** Built-in RC522 tag scan simulator (`ISSUE` / `RETURN` modes, Green/Red LED feedback) and ESP32 payload blueprint.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Routing & Icons:** React Router, Lucide React
- **Database:** Supabase (PostgreSQL) with Local Demo Mode fallback

## Getting Started Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
   *(On Windows PowerShell, use `npm.cmd install` if script execution is restricted.)*

2. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

3. **Optional — Connect Supabase:**
   - Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor.
   - Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - Restart the dev server.
