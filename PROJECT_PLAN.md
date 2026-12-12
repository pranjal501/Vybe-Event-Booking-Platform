# VYBE — Project Implementation Plan

**Brand:** VYBE  
**Tagline:** *Discover. Experience. Remember.*  
**Scope:** Production-grade full-stack Event Ticket Booking Platform with transactional PostgreSQL seat management, JWT authentication, role-based access control, editorial dark-mode frontend, and strict TDD workflow.

---

## 1. Functional Requirements

### 1.1 Public & Consumer Discovery
- **Landing / Home Page (`/`)**:
  - Editorial navigation bar (VYBE wordmark/logo, Explore, Categories, My Bookings, Auth/Profile, Admin Dashboard when `ADMIN`).
  - Hero section with headline *"Your next unforgettable experience starts here."*, supporting copy, integrated search bar communicating with the backend, featured editorial visual, and Explore Events CTA.
  - Featured events showcase with category, date/time, venue, exact price, seat availability badge, and Details CTA.
  - Category discovery grid: `Music`, `Technology`, `Sports`, `Theatre`, `Conferences`, `Art and Culture`.
  - Upcoming events feed, conversion CTA band, and structured footer.
- **Event Explorer Page (`/events`)**:
  - Backend-driven search by event name, venue, or keyword (`q`, `name`, `venue`).
  - Backend-driven filtering by `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`.
  - Sorting by `date` or `price` (`asc` / `desc`).
  - Server-side pagination with clear filters control and responsive multi-column grid.
- **Event Details Page (`/events/:id`)**:
  - Cover photography, event code badge, category, formatted date/time, venue, full description, ticket price, and real-time `availableSeats / totalSeats`.
  - Interactive ticket quantity selector with live total calculation and availability bounds.
  - Login gate prompt for unauthenticated visitors (preserving redirect back to event).
  - Booking disabled states when sold out, event has started, or event has passed.
  - Instant confirmation feedback with booking reference and quick link to My Bookings.

### 1.2 Authentication & User Account
- **Registration (`/register`) & Login (`/login`)**:
  - Full name, email, password, confirm password (register); email, password (login).
  - Password visibility toggle, React Hook Form + Zod client validation, clear API error rendering, loading spinners, Sonner toast notifications.
  - Public registration strictly creates `USER` accounts; role escalation is impossible.
- **My Bookings (`/bookings`)**:
  - Lists authenticated user's bookings with event title, date/time, venue, booking ID, ticket count, total amount (preserved from booking time), booked timestamp, and status (`CONFIRMED` / `CANCELLED`).
  - Cancellation permitted only when owned by logged-in user, status is `CONFIRMED`, and `eventDateTime > now`.
  - Accessible confirmation modal before executing cancellation, refreshing both bookings and event availability.
- **User Profile (`/profile`)**:
  - Displays user details, email, account role badge, and live booking statistics (total tickets booked, upcoming confirmed bookings, total bookings).

### 1.3 Administration Dashboard (`/admin`)
- Restricted exclusively to `ADMIN` accounts (enforced on backend API and frontend route guards).
- **Overview Metrics**: Total events, upcoming events, total bookings, confirmed tickets, cancelled bookings, confirmed booking revenue (computed via exact decimal arithmetic).
- **Event Management**: Create event (with unique `eventCode`, category, venue, date, time, ticket price, total seats, description, cover image URL), edit event, delete event (blocked if confirmed bookings exist), search/filter events, view details, and add seats (`POST /api/events/:id/add-seats`).
- **Booking Management**: View all bookings across users/events, search by booking ID, filter by event and status (`CONFIRMED` / `CANCELLED`).

---

## 2. Core Business Rules (Non-Negotiable)
1. **Unique Event Code**: Enforced at both DB (`@unique`) and service layer (`409 Conflict` on create/update collision).
2. **Ticket Validation**: Integer `>= 1` and `<= availableSeats`; invalid payloads never mutate state.
3. **No Past Events**: Full timestamp comparison (`eventDateTime <= now` rejected).
4. **Immutable Booking Price Snapshot**: `totalPrice = ticketPriceAtBooking × tickets` using `Decimal`, unaffected by later event price edits.
5. **Seat Accounting**: Decrement on booking, increment on cancellation, invariant `0 <= availableSeats <= totalSeats` enforced by application + DB `CHECK` constraints.
6. **Cancellation Authorization & Timing**: Owner-only, `CONFIRMED`-only, before `eventDateTime`, transactional.
7. **Concurrency Safety**: PostgreSQL transaction with `SELECT ... FOR UPDATE` row-level locking on the target event row so simultaneous requests cannot oversell seats.
8. **Safe Event Deletion**: Reject deletion with `409 Conflict` when confirmed bookings exist; never leave orphaned bookings.

---

## 3. Phased Execution Plan (TDD-First)

| Phase | Scope | Key Deliverable |
| --- | --- | --- |
| 1 | Architecture & planning | `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `TESTING_STRATEGY.md` |
| 2–3 | Workspace, Git, PostgreSQL, Prisma | Monorepo structure, `docker-compose.yml`, PostgreSQL setup, Prisma schema & migrations |
| 4 | Auth TDD (Red → Green → Refactor) | Auth tests + JWT, bcrypt, rate limiting, Zod validation, `register`, `login`, `me` |
| 5 | Events TDD (Red → Green → Refactor) | Event tests + CRUD, unique `eventCode`, backend search/filter/sort/pagination |
| 6–7 | Bookings, Cancellations & Concurrency TDD | Transactional booking, `FOR UPDATE` concurrency tests, cancellation, seat expansion, admin metrics |
| 8 | API integration & Seed Data | 15+ realistic upcoming events, dev accounts, full backend integration pass |
| 9–14 | Editorial Dark Frontend | Design system, Landing, Explorer, Event Details, Auth, My Bookings, Profile, Admin Dashboard |
| 15 | Frontend & E2E Testing | Vitest + React Testing Library + Playwright E2E suite |
| 16–18 | Security, Screenshots, Docs & Verification | Security audit, live app screenshots, `README.md`, `prompts/` history, full CI check |
