# Medical Report Management System

Modular monolith for hospital worker registration, medical report PDF upload, and agency monitoring.

## Stack

- Node.js + Express.js
- MySQL 8 + Prisma
- React + Vite + Tailwind CSS (integrated into the same deployment)
- Session auth, Argon2id, Helmet, rate limiting

## Project layout

```text
config/          # environment, db, security, session, upload, logger
modules/         # auth, admin, hospitals, agencies, agents, workers, reports, dashboard, audit, public
client/          # React frontend
prisma/          # schema + seed
app.js / server.js
docs/PRD.md
docs/ASSUMPTIONS.md
```

No `src/` directory (per PRD).

## Prerequisites

- Node.js 20+
- MySQL 8.x running locally

## Setup

1. Create the database:

```sql
CREATE DATABASE medical_report_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Copy environment file and adjust credentials:

```bash
copy .env.example .env
```

3. Install and initialize:

```bash
npm run setup
```

Or step by step:

```bash
npm install
npm install --prefix client
npm run db:generate
npm run db:push
npm run db:seed
npm run build
```

## Run

Development (API with watch):

```bash
npm run dev
```

Frontend Vite dev server (proxies `/api` to port 3000):

```bash
npm run dev:client
```

Production-style (serves built client from Express):

```bash
npm run build
npm start
```

Open http://localhost:3000

## Default Super Admin

- Username: `superadmin`
- Password: `ChangeMeNow!123`

Change immediately after first login.

## Core flows

1. Super Admin creates hospitals and agencies
2. Hospital creates agents, registers workers (with agency), uploads PDF reports + status
3. Agency monitors Total / Fit / Unfit / Failed Up and searches reports (read-only)
4. Public Find Report: passport + worker-name verification

See `docs/PRD.md` and `docs/ASSUMPTIONS.md` for requirements and open-question defaults.
