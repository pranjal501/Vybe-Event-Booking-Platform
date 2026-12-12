# VYBE — System Architecture

## 1. High-Level Architecture

VYBE is structured as a decoupled full-stack TypeScript application with strict separation of concerns across presentation, API transport, domain business logic, and transactional PostgreSQL persistence.

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite)                      │
│  React Router │ TanStack Query │ React Hook Form + Zod │ Motion │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTPS / REST JSON (Bearer JWT)
┌───────────────────────────────▼─────────────────────────────────┐
│                Backend API (Node.js + Express)                  │
│  Helmet │ CORS │ Rate Limiter │ Zod Middleware │ JWT Auth Guard │
│  Controllers  ──►  Services (Decimal + Tx Logic)  ──►  Repos    │
└───────────────────────────────┬─────────────────────────────────┘
                                │ Prisma ORM + Row-Level Locks
┌───────────────────────────────▼─────────────────────────────────┐
│                       PostgreSQL 16                             │
│  Users │ Events │ Bookings │ Constraints │ Indexes │ ACID Tx    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Repository Folder Structure

```text
vybe/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts
│   │   │   └── prisma.ts
│   │   ├── controllers/
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   ├── rateLimit.middleware.ts
│   │   │   └── validate.middleware.ts
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/        # Business rules, Decimal INR math, FOR UPDATE tx, analytics, audits
│   │   ├── types/
│   │   ├── utils/
│   │   │   ├── apiMetricsStore.ts
│   │   │   ├── AppError.ts
│   │   │   ├── errorLogStore.ts
│   │   │   ├── jwt.ts
│   │   │   └── password.ts
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── setup.ts
│   │   ├── auth.test.ts
│   │   ├── events.test.ts
│   │   ├── bookings.test.ts
│   │   ├── concurrency.test.ts
│   │   ├── admin.test.ts
│   │   ├── adminControlCenter.test.ts
│   │   └── health.test.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   ├── events/
│   │   │   ├── bookings/
│   │   │   └── admin/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── tests/
│   ├── e2e/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/
│   └── screenshots/
├── prompts/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── PROJECT_PLAN.md
├── ARCHITECTURE.md
├── API_DOCUMENTATION.md
├── TESTING_STRATEGY.md
└── README.md
```

---

## 3. Database Schema & Entity-Relationship Design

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

### Database Constraints & Indexes
- `User`: Unique index on `email`.
- `Event`: Unique index on `eventCode`; indexes on `eventDateTime`, `category`, `ticketPrice`; SQL `CHECK` constraints enforcing `totalSeats > 0`, `availableSeats >= 0`, `availableSeats <= totalSeats`, `ticketPrice >= 0`.
- `Booking`: Foreign keys `userId -> User(id)` (`ON DELETE RESTRICT`) and `eventId -> Event(id)` (`ON DELETE RESTRICT`); indexes on `userId`, `eventId`, `status`, `bookedAt`; SQL `CHECK` constraint enforcing `tickets >= 1` and `totalPrice >= 0`.

---

## 4. Transactional Concurrency & Monetary Design

### Row-Level Locking for Bookings
When two users race for the last remaining seats (e.g., 5 seats left, User A requests 4, User B requests 3):
1. Both requests enter `prisma.$transaction(async (tx) => { ... })`.
2. Each executes `SELECT id, "eventDateTime", "ticketPrice", "totalSeats", "availableSeats" FROM "Event" WHERE id = $1 FOR UPDATE`.
3. PostgreSQL grants the exclusive row lock to one transaction first and blocks the second until the first commits or rolls back.
4. Transaction 1 sees 5 seats, decrements to 1, creates booking with `totalPrice = Decimal(ticketPrice).mul(4)`, and commits.
5. Transaction 2 resumes, reads the updated committed state (`1` seat remaining), rejects with `409 Conflict` (`Insufficient seats available`), and rolls back cleanly.

### Exact Monetary Arithmetic (INR)
- All ticket prices, booking totals, and admin analytics are stored in **Indian Rupees (INR)** as `DECIMAL(10,2)` in PostgreSQL and manipulated using `Prisma.Decimal` (`decimal.js`) in TypeScript—never IEEE-754 floating-point math. Frontend rendering uses `formatCurrency()` (`Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`).

---

## 5. UI Design System

| Token | Value | Usage |
| --- | --- | --- |
| `--bg-primary` | `#101114` | Page canvas |
| `--bg-secondary` | `#181A20` | Elevated panels, nav, filters |
| `--bg-card` | `#20232B` | Event cards, modals, tables |
| `--accent-primary` | `#D6FF62` | Primary CTAs, active status highlights |
| `--accent-secondary` | `#B9A5FF` | Category accents, editorial badges |
| `--text-primary` | `#F5F5F2` | Headlines & primary body copy |
| `--text-secondary` | `#A4A6AE` | Metadata, labels, captions |
| `--border-subtle` | `rgba(255,255,255,0.09)` | Hairline borders & dividers |
| Display Font | `Manrope` | Hero & editorial headings |
| Body Font | `DM Sans` | Paragraphs, controls, inputs |
| Mono Font | `JetBrains Mono` | Event codes, booking IDs, tabular prices |
