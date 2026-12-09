# SWMS: Smart Waste Management System

Doorstep recyclable-waste pickup for Mangaluru: citizens book a pickup, track the collector live, pay online and
earn eco-points, while admins and collectors run operations from their own apps. One API and one PostgreSQL
database back all three frontends.

## Repository layout

```
SWMS/
├── backend/                     REST API (Express + TypeScript), Prisma schema, tests
│   ├── server.ts                  Entry point
│   ├── server/                    Routes, services, adapters (SMS, payments, maps, storage), realtime SSE
│   ├── prisma/                    schema.prisma + SQL migrations
│   ├── scripts/                   One-off maintenance scripts
│   └── tests/                     API and service tests (vitest + supertest)
│
├── frontend/
│   ├── customer-portal/           Citizens: booking, live tracking, rewards, exchange   (React 19, port 5175)
│   ├── admin-dashboard/           SwachhaAdmin: pickups, collectors, users, rewards     (React 19, port 5173)
│   └── collector-app/             Field staff: assigned pickups, navigation, PIN check  (React 19, port 5174)
│
├── infra/                       docker-compose.yml for local PostgreSQL
├── docs/
│   ├── architecture/              System design and project review guide
│   ├── design/                    Design briefs
│   ├── reference/                 Earlier READMEs kept for reference (paths may be outdated)
│   └── ai-skills/                 AI assistant playbooks (see its README)
├── CLAUDE.md                    Project notes for Claude Code
└── package.json                 Root convenience scripts (no shared dependencies)
```

Each of `backend/` and the three `frontend/*` apps is a separate npm project with its own `package.json`,
lockfile and `node_modules`.

## Architecture

```
 customer-portal :5175 ─┐
 admin-dashboard :5173 ─┼── /api (Vite proxy) ──►  backend :3000  ──► PostgreSQL :5432
 collector-app   :5174 ─┘                          (Express, Prisma, SSE live updates)
```

- Customer API under `/api/*`, admin API under `/api/admin/*` (JWT), health check at `/health`.
- The backend keeps state in memory and persists it to PostgreSQL through Prisma.
- Live collector location and status changes are pushed to clients over server-sent events.

## Prerequisites

- Node.js 20+ and npm
- Docker (for the local PostgreSQL container)

## Quick start

Run these from the repository root.

```bash
# 1. Install every project
npm run install:all

# 2. Create local environment files
cp backend/.env.example backend/.env
cp infra/.env.example infra/.env
cp frontend/admin-dashboard/.env.example frontend/admin-dashboard/.env   # optional
# Windows PowerShell: copy backend\.env.example backend\.env  (and so on)

# 3. Start PostgreSQL and apply migrations
npm run db:up
npm run db:migrate

# 4. Start the API, then any frontend you need (each in its own terminal)
npm run dev:backend
npm run dev:customer
npm run dev:admin
npm run dev:collector
```

If port 5432 is already used on your machine, set `POSTGRES_PORT` in `infra/.env` (for example `5434`) and use
the same port in `DATABASE_URL` in `backend/.env`.

## Local URLs and demo logins

| App | URL | Login |
|---|---|---|
| Backend API | http://localhost:3000 (`/health`) | n/a |
| Customer portal | http://localhost:5175 | Mobile number + OTP (printed in the backend terminal in dev) |
| Admin dashboard | http://localhost:5173 | `admin@swms.local` / `admin123` |
| Collector app | http://localhost:5174 | see `frontend/collector-app/README.md` |

These are development defaults only. Set `ADMIN_TOKEN_SECRET` and `ADMIN_PASSWORD_HASH` (or `ADMIN_PASSWORD`)
in `backend/.env` before exposing the API anywhere.

## Common commands

| Command | What it does |
|---|---|
| `npm run install:all` | Install dependencies in all four projects |
| `npm run db:up` / `db:down` | Start / stop the PostgreSQL container |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run dev:backend` / `dev:customer` / `dev:admin` / `dev:collector` | Run one service in dev mode |
| `npm run build` | Build the three frontends (output in each app's `dist/`) |
| `npm run lint` | Type-check the backend and customer portal |
| `npm test` | Run backend and customer-portal tests |

## Production note

`NODE_ENV=production npm --prefix backend start` serves the API and, if present, the built customer portal from
`frontend/customer-portal/dist` (override with `CUSTOMER_PORTAL_DIST`). The admin dashboard and collector app
are static builds that need to be hosted separately and pointed at the API (`VITE_API_URL`).

## Documentation

- [docs/architecture/project-review-guide.md](docs/architecture/project-review-guide.md): system design, data model, pickup state machine, API reference
- [docs/reference/customer-portal-and-api-readme.md](docs/reference/customer-portal-and-api-readme.md): earlier README for the customer app and API
- [frontend/collector-app/README.md](frontend/collector-app/README.md): collector app features
