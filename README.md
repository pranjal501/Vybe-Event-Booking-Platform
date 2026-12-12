# VYBE — Discover. Experience. Remember.

A production-quality, full-stack **Event Ticket Booking Platform** built with React, TypeScript, Express, Prisma, and PostgreSQL. Designed with a dark editorial consumer aesthetic, strict role-based access control, exact decimal monetary accounting, and PostgreSQL row-level locking to prevent concurrent overselling.

---

## Product Overview

VYBE delivers two cohesive experiences on top of a single transactional PostgreSQL core:

1. **Consumer Discovery & Booking Experience**: Editorial landing showcase, backend-powered event explorer (search by name/venue, filter by category, date window, and **INR** price bounds, sort, paginate), rich event details with live seat availability, instant ticket reservations, personal pass management (`My Bookings`) with owner-only pre-event cancellations, and user profile statistics.
2. **Backend Admin Control Center (`/admin/control-center`)**: Isolated 9-module administration suite featuring Overview KPIs & charts (`INR` / `₹`), User Management (search, role updates with last-admin protection, suspend/reactivate), Event Management (CRUD, unique `eventCode`, INR ticket pricing, `+ Seats`), Booking Management, Revenue & Financial Analytics (`₹`), Database Management (PostgreSQL connectivity, latency, table counts, Prisma migrations), API Management (route registry & live traffic/error metrics), System Monitoring, and append-only Audit Logs Display.

---

## Key Features

- **Dark Editorial Design System**: Custom `#101114` / `#181A20` / `#20232B` surface hierarchy paired with `#D6FF62` electric lime and `#B9A5FF` soft lavender accents, `Manrope` display headlines, `DM Sans` UI typography, and `JetBrains Mono` tabular figures.
- **Transactional Concurrency Safety**: Booking and cancellation operations acquire PostgreSQL row-level locks (`SELECT ... FOR UPDATE`) inside `prisma.$transaction`, ensuring simultaneous buyers racing for the last seats can never oversell inventory.
- **Exact Monetary Accounting (INR / ₹)**: All ticket prices, booking totals, and admin revenue analytics use **Indian Rupees (`INR`, `₹`)** formatted via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`, stored as `DECIMAL(10, 2)` in PostgreSQL, and calculated with `Prisma.Decimal` in application services—never IEEE-754 floating-point math. Historical booking totals remain immutable even if an event's price is later updated.
- **Security Hardening**: `bcrypt` password hashing, JWT authentication, backend-enforced RBAC (`USER` vs `ADMIN`), Zod input validation on every endpoint, parameterized Prisma queries, Helmet security headers, strict CORS allowlisting, and auth rate limiting.
- **Automated Testing (TDD)**: Built Red → Green → Refactor with real PostgreSQL integration/concurrency tests, React Testing Library component tests, and Playwright end-to-end tests.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query v5, Axios, React Hook Form, Zod, Framer Motion, Lucide React, Sonner |
| **Backend** | Node.js, Express 4, TypeScript, Prisma ORM, Zod, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, `express-rate-limit` |
| **Database** | PostgreSQL (Docker Compose + local PostgreSQL runner), Prisma Migrations, SQL `CHECK` constraints & indexes |
| **Testing** | Vitest, Supertest, `@vitest/coverage-v8`, React Testing Library, JSDOM, Playwright |

---

## Architecture & Folder Structure

Detailed planning and design specs live in:
- [PROJECT_PLAN.md](./PROJECT_PLAN.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md)

```text
vybe/
├── backend/
│   ├── prisma/
│   │   ├── migrations/20261212000000_init/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/          # Env validation & Prisma singleton
│   │   ├── controllers/     # HTTP request/response mapping
│   │   ├── middleware/      # Auth, RBAC, Zod validation, rate-limit, errors
│   │   ├── repositories/    # Parameterized Prisma & SQL data access
│   │   ├── routes/          # Express route modules
│   │   ├── scripts/         # Local PostgreSQL dev runner (pg-dev.ts)
│   │   ├── services/        # Business rules, Decimal math, FOR UPDATE tx
│   │   ├── types/           # Express & module declarations
│   │   ├── utils/           # AppError, bcrypt helpers, JWT helpers
│   │   ├── validators/      # Reusable Zod schemas
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/               # Vitest + Supertest real-PostgreSQL suites
├── frontend/
│   ├── e2e/                 # Playwright E2E tests & screenshot runner
│   ├── src/
│   │   ├── api/             # Axios client & typed endpoint modules
│   │   ├── components/      # UI primitives, layout, route guards, modals
│   │   ├── context/         # AuthContext & session restoration
│   │   ├── pages/           # Home, Explorer, Details, Auth, Bookings, Profile, Admin
│   │   ├── types/           # Frontend domain types
│   │   └── utils/           # Currency & date formatting
│   └── tests/               # Vitest + React Testing Library suites
├── docs/screenshots/        # Live captured application screenshots
├── prompts/                 # Original AI conversation transcript export
├── scripts/run-e2e.mjs      # Automated full-stack E2E & screenshot runner
├── docker-compose.yml
├── render.yaml
└── .env.example
```

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives

    USER {
        uuid id PK
        string name
        string email UK
        string passwordHash
        enum role "USER | ADMIN"
        datetime createdAt
        datetime updatedAt
    }

    EVENT {
        uuid id PK
        string eventCode UK
        string name
        string venue
        string category
        string description
        datetime eventDateTime
        decimal ticketPrice "Decimal(10,2)"
        int totalSeats
        int availableSeats
        string imageUrl
        datetime createdAt
        datetime updatedAt
    }

    BOOKING {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        int tickets
        decimal totalPrice "Decimal(10,2)"
        enum status "CONFIRMED | CANCELLED"
        datetime bookedAt
        datetime cancelledAt
        datetime createdAt
        datetime updatedAt
    }
```

Database-level SQL constraints in [migration.sql](./backend/prisma/migrations/20261212000000_init/migration.sql):
- Unique indexes on `users(email)` and `events(eventCode)`
- Query indexes on `events(eventDateTime)`, `events(category)`, `events(ticketPrice)`, and `bookings(userId, eventId, status, bookedAt)`
- `CHECK` constraints enforcing `totalSeats > 0`, `availableSeats >= 0`, `availableSeats <= totalSeats`, `ticketPrice >= 0`, `tickets >= 1`, and `totalPrice >= 0`
- `ON DELETE RESTRICT` foreign keys preventing orphaned bookings

---

## API Endpoint Summary

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and PostgreSQL readiness check |
| `POST` | `/api/auth/register` | Public | Register a `USER` account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Current user profile and booking stats |
| `GET` | `/api/events` | Public | List events with pagination & sorting |
| `GET` | `/api/events/search` | Public | Search/filter by `q`, `name`, `venue`, `category`, dates, price |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create event (`409` on duplicate `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event (`409` on duplicate `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete event (`409` if confirmed bookings exist) |
| `POST` | `/api/events/:id/book` | Authenticated | Transactionally book `1..N` tickets |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically expand event capacity |
| `GET` | `/api/bookings/me` | Authenticated | List current user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel confirmed booking before event start |
| `GET` | `/api/bookings` | Admin | List/filter all bookings across users & events |
| `GET` | `/api/admin/dashboard` | Admin | Legacy admin KPI summary with INR revenue |
| `GET` | `/api/admin/analytics` | Admin | Control Center overview, charts & INR revenue analytics |
| `GET` | `/api/admin/users` | Admin | Search/filter users and manage roles/status |
| `GET` | `/api/admin/database-health` | Admin | PostgreSQL health, latency, table counts & migrations |
| `GET` | `/api/admin/api-routes` | Admin | Registered Express API endpoint catalog |
| `GET` | `/api/admin/api-metrics` | Admin | Live API request counts, latency & recent errors |
| `GET` | `/api/admin/system-health` | Admin | Runtime health, uptime, activity stream & error log |
| `GET` | `/api/admin/activity-logs` | Admin | Paginated append-only administrator audit log |

Full request/response contracts are documented in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md). For Windows local PostgreSQL 19 configuration, see [MANUAL_SETUP.md](./MANUAL_SETUP.md) or launch directly with [scripts/start-dev.ps1](./scripts/start-dev.ps1).

---

## Booking Business Rules & Concurrency Handling

1. **Unique Event Code**: Enforced in PostgreSQL (`UNIQUE`) and service layer (`409 Conflict` on create or update collision).
2. **Strict Ticket Quantities**: Must be a positive integer `>= 1` and `<= availableSeats`. Decimals, zero, negative numbers, and non-numeric inputs return `400` without mutating the database.
3. **Full Timestamp Validation**: Events whose `eventDateTime <= now` cannot be booked or cancelled.
4. **Immutable Booking Totals**: `totalPrice = ticketPriceAtBooking × tickets` via `Prisma.Decimal`. Future event price edits do not alter past bookings.
5. **Atomic Seat Accounting**: Booking decrements `availableSeats`; cancellation restores `availableSeats` while enforcing `0 <= availableSeats <= totalSeats`.
6. **Concurrency Control**: `bookTickets`, `cancelBooking`, and `addSeats` execute inside `prisma.$transaction` using `SELECT ... FOR UPDATE` on the target `events` row. Simultaneous requests serialize cleanly on that row, guaranteeing zero overselling under race conditions.
7. **Safe Deletion**: Deleting an event with `CONFIRMED` bookings returns `409 Conflict`.

---

## Setup & Running Locally

### Prerequisites
- Node.js `>= 20` (tested on `v23.1.0`) and npm `>= 10`
- PostgreSQL 16+ (via Docker Compose **or** the built-in local PostgreSQL runner in `backend/src/scripts/pg-dev.ts`)

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy `.env.example` into `backend/.env` and `frontend/.env` (adjust `DATABASE_URL` and `JWT_SECRET` as needed):
```bash
# backend/.env
DATABASE_URL="postgresql://vybe:vybe_dev_password@127.0.0.1:5432/vybe_db?schema=public"
TEST_DATABASE_URL="postgresql://vybe:vybe_dev_password@127.0.0.1:5434/vybe_test_db?schema=public"
PORT=4000
NODE_ENV="development"
JWT_SECRET="replace-with-a-secure-random-jwt-secret-min-32-chars"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173,http://127.0.0.1:5173"

# frontend/.env
VITE_API_URL="http://127.0.0.1:4000/api"
```

### 3. Database Setup, Migrations & Seed
**Option A — Docker Compose:**
```bash
docker compose up -d postgres
npm --prefix backend run prisma:migrate:deploy
npm --prefix backend run prisma:seed
```

**Option B — Existing Windows PostgreSQL Installation (e.g. PostgreSQL 19):**
```powershell
# Ensure the Windows PostgreSQL service is running
net start postgresql-x64-19
# Set DATABASE_URL in backend/.env to your postgres credentials & "vybe" database
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate:deploy
npm --prefix backend run prisma:seed
```

**Option C — Local Portable PostgreSQL Runner:**
```bash
npm --prefix backend run pg:start
npm --prefix backend run prisma:seed
```

> **Development-Only Seed Accounts** (never use in production):
> - **Admin**: `admin@vybe.com` / `VybeAdmin2026!`
> - **User**: `user@vybe.com` / `VybeUser2026!`

### 4. Start Backend & Frontend
```bash
# Terminal 1 (Backend on http://127.0.0.1:4000)
npm run dev:backend

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev:frontend
```

---

## Test Execution & Actual Verified Results

### Commands
```bash
# Backend integration & concurrency tests (against real PostgreSQL) + V8 coverage
npm --prefix backend run test:coverage

# Frontend Vitest + React Testing Library suite
npm --prefix frontend test

# Full-stack Playwright End-to-End suite (starts Postgres, seeds, boots API & preview, runs Chromium)
node scripts/run-e2e.mjs e2e

# TypeScript & ESLint checks + Production builds
npm run typecheck
npm run lint
npm run build
```

### Actual Executed Test Report

| Suite | Environment | Result | Notes |
| --- | --- | --- | --- |
| **Backend Integration & Concurrency** (`backend/tests/*.test.ts`) | Real PostgreSQL 19 (`127.0.0.1:5432`) | **7 files, 37/37 passed** | Auth (8), Events (6), Bookings & Rules (7), Concurrency (2), Admin (3), Health/Root/CORS/DB 503 (6), Admin Control Center + DB/API Health (5) |
| **Backend Code Coverage** (`vitest --coverage`) | `@vitest/coverage-v8` | **85.32% Stmts / 85.32% Lines / 96.59% Funcs** | `services`: 90.29%, `repositories`: 89.82%, `controllers`: 86.62%, `utils`: 97.24%, `validators`: 99.11% |
| **Frontend Component & UI** (`frontend/tests/*.test.tsx`) | Vitest + React Testing Library + JSDOM | **5 files, 14/14 passed** | INR currency formatter (`format.test.ts`), Auth & Registration, Explorer INR filters/error states, Booking INR totals & cancel modal, Admin Control Center guard & overview |
| **End-to-End Browser Suite** (`frontend/e2e/vybe.spec.ts`) | Playwright Chromium against live Vite + Express + PostgreSQL 19 | **4/4 passed** | Immediate registration + INR browsing, Consumer login/search/INR book/cancel, Admin Control Center all 9 modules + INR CRUD, Mobile overflow check |
| **Typecheck, Lint & Production Build** | `tsc`, `eslint`, `vite build` | **0 errors** | Both `backend` and `frontend` pass cleanly |

---

## Screenshots (Live Running Application)

| Home Hero | Event Explorer (INR) |
| --- | --- |
| ![VYBE Home Hero](./docs/screenshots/01-home-hero.png) | ![VYBE Event Explorer](./docs/screenshots/02-events-explorer.png) |

| Event Details & INR Booking | My Bookings |
| --- | --- |
| ![VYBE Event Details](./docs/screenshots/03-event-details.png) | ![VYBE My Bookings](./docs/screenshots/04-my-bookings.png) |

| Admin Control Center Overview | User Management |
| --- | --- |
| ![VYBE Control Center Overview](./docs/screenshots/05-admin-dashboard.png) | ![VYBE Admin Users](./docs/screenshots/07-admin-users.png) |

| Event Management | Booking Management |
| --- | --- |
| ![VYBE Admin Events](./docs/screenshots/08-admin-events.png) | ![VYBE Admin Bookings](./docs/screenshots/09-admin-bookings.png) |

| Revenue & Analytics (₹) | Database Management |
| --- | --- |
| ![VYBE Admin Analytics](./docs/screenshots/10-admin-analytics.png) | ![VYBE Database Management](./docs/screenshots/11-admin-database.png) |

| API Management | Mobile Responsive View |
| --- | --- |
| ![VYBE API Management](./docs/screenshots/12-admin-api.png) | ![VYBE Mobile Home](./docs/screenshots/06-mobile-home.png) |

---

## Deployment Readiness

- **Frontend (Vercel / Netlify)**: Configured with [frontend/vercel.json](./frontend/vercel.json) SPA fallback rewrites. Set `VITE_API_URL` to your deployed API URL and run `npm --prefix frontend run build` (`dist/`).
- **Backend & Managed PostgreSQL (Render / Railway / AWS)**: Configured with [render.yaml](./render.yaml) including `prisma migrate deploy` pre-deploy command and `/api/health` readiness probe. Set `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` in the hosting environment.

---

## My AI Usage

- **AI Tools Used**: **Google Antigravity** (used throughout planning, scaffolding, TDD test creation, implementation, debugging, and verification). ChatGPT was not used for this project.
- **Where AI Helped**: Structuring the layered Express/Prisma/React architecture, drafting comprehensive Vitest/Supertest/Playwright test matrices, implementing the editorial dark UI system, and writing documentation.
- **Code Review & Verification**: All generated code was verified via strict TypeScript (`tsc --noEmit`), ESLint, V8 coverage reports against real PostgreSQL, and live browser inspection of captured screenshots.
- **Test Design & Debugging**: Tests were written before implementation in TDD Red → Green cycles. Key real-world bugs diagnosed and resolved during execution included:
  - Stripping a PowerShell-injected UTF-8 BOM from `migration.sql` and enforcing UTF-8/C locale on Windows PostgreSQL cluster initialization (`22P05` error).
  - Resolving a Windows `embedded-postgres` teardown hang caused by `AsyncExitHook` waiting on an exited process handle, solved by managing `initdb`/`pg_ctl` lifecycle cleanly.
  - Fixing a missing `vite-env.d.ts` type reference and relative import path in `AdminDashboardPage.tsx`.
  - Adding `ScrollToTop` routing behavior after inspecting the captured live `EventDetailsPage` screenshot.
- **What Was Learned**: Combining PostgreSQL `SELECT ... FOR UPDATE` row locks inside Prisma transactions with database-level `CHECK` constraints eliminates race-condition overselling cleanly without complex application retry loops, while inspecting live rendered screenshots catches UX polish issues (like scroll restoration) that unit tests miss.
- **Original AI Session History**: Preserved unedited in [prompts/antigravity-session-transcript.jsonl](./prompts/antigravity-session-transcript.jsonl).

---

## Known Limitations & Future Improvements

- **Email & Payment Webhooks**: Current bookings confirm seats immediately without an external payment gateway (Stripe) or transactional email receipt delivery.
- **QR Ticket Passes**: Generating signed QR codes per confirmed booking for venue check-in scanning.
- **Waitlist & Seat Maps**: Adding numbered venue seat-map selection and automated waitlist notifications when cancellations restore inventory.
