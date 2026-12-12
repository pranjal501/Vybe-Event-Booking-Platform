# VYBE — Testing Strategy

## 1. Philosophy & TDD Workflow

Every backend module is built strictly following **Red → Green → Refactor**:
1. **RED**: Write failing automated tests against real PostgreSQL for the contract and edge cases.
2. **GREEN**: Write minimal clean repository/service/controller/route code to pass the tests.
3. **REFACTOR**: Improve modularity, types, and query performance while re-running the suite.

No in-memory databases (`pg-mem`, `sqlite`, mocked Prisma) are used for backend integration tests—all backend suites execute against a real PostgreSQL instance with clean per-test/per-suite isolation.

---

## 2. Test Pyramid & Tooling

| Layer | Tools | Scope |
| --- | --- | --- |
| Backend Integration & Service Tests | Vitest + Supertest + Real PostgreSQL | Auth, Events, Search/Filters, Bookings, Cancellations, Concurrency (`Promise.all`), Admin RBAC, Error Handling |
| Frontend Component & Integration Tests | Vitest + React Testing Library + JSDOM | Form validation, Login/Register flows, Event listing & filtering, Booking UI, Cancellation modal, Admin UI gating, Error & Loading states |
| End-to-End (E2E) Browser Tests | Playwright | Live full-stack browser flows across Desktop & Mobile against real API + PostgreSQL |

---

## 3. Mandatory Test Coverage Matrix

### Authentication (`backend/tests/auth.test.ts`)
- Successful registration (`USER` role enforced even if `role: "ADMIN"` sent)
- Duplicate email rejection (`409`)
- Invalid email rejection (`400`)
- Weak password rejection (`400`)
- Successful login & JWT issuance (`200`)
- Incorrect password / non-existent user rejection (`401`)
- JWT verification & protected route access (`401` on missing/tampered token, `200` on valid token)

### Events (`backend/tests/events.test.ts`)
- Admin can create event (`201`)
- Normal user cannot create/update/delete event (`403`)
- Duplicate `eventCode` on create (`409`)
- Successful event update (`200`)
- Duplicate `eventCode` on update (`409`)
- Event deletion succeeds when no confirmed bookings; blocked (`409`) when confirmed bookings exist
- Event listing & pagination
- Search by name, search by venue, category filtering, date range filtering, price range filtering, sorting

### Bookings, Cancellations & Concurrency (`backend/tests/bookings.test.ts`, `backend/tests/concurrency.test.ts`)
- Successful single and multi-ticket booking (`201`)
- Invalid ticket quantities: `0`, negative, decimal (`1.5`), non-numeric (`400`, DB unchanged)
- Insufficient seats (`409`) and sold-out event (`409`)
- Past event booking rejection with exact timestamp boundary (`400`)
- Exact `totalPrice = ticketPrice * tickets` and preservation after event price update
- Seat count reduction (`availableSeats`)
- Booking ownership check on cancellation (`403` for another user)
- Successful cancellation (`200`), seat restoration (`availableSeats` increased, `<= totalSeats`)
- Double cancellation rejection (`400`)
- Cancellation after event starts rejection (`400`)
- **Concurrent Booking Race**: 5 seats available, User A requests 4 and User B requests 3 via `Promise.all` -> strictly 1 succeeds (`201`) and 1 fails (`409`), `availableSeats === 1`. Plus multi-request burst test (e.g., 10 concurrent buyers for 4 seats).

### Admin & Control Center (`backend/tests/admin.test.ts`, `backend/tests/adminControlCenter.test.ts`)
- Unauthorized access to all `/api/admin/*`, `/api/bookings`, and `/api/events/:id/add-seats` routes (`401`/`403`)
- Admin adds seats (`200`), invalid/negative/zero/excessive seat counts rejected (`400`)
- Admin dashboard & Control Center analytics in INR (`currency: 'INR'`, exact decimal revenue)
- User management (search, role changes with last-admin protection, suspend/reactivate)
- Database health (`GET /api/admin/database-health`), API registry (`GET /api/admin/api-routes`), API metrics (`GET /api/admin/api-metrics`), system health, and append-only audit logs

### Frontend (`frontend/tests/*.test.tsx`)
- INR currency formatting (`format.test.ts`: `₹499`, `₹1,499`, `₹1,25,000`, decimal `multiplyPrice`)
- Registration validation errors & immediate redirect after account creation
- Login flow, password visibility toggle & error banner
- Event listing, search, and INR filter API parameter calls (`Min ₹` / `Max ₹`)
- Booking quantity calculation in `₹`, sold-out/past-event disablement, confirmation
- Cancellation modal flow
- Admin Control Center route gating & sidebar modules

### End-to-End (`frontend/e2e/vybe.spec.ts`)
- Register and browse INR events immediately without email verification
- Login, search events, book tickets in INR (`₹`), view My Bookings & cancel with modal confirmation
- Admin login, access all 9 Control Center modules (Overview, Users, Events, Bookings, Revenue & Analytics, Database Management, API Management, System Monitoring, Audit Logs), create/update event in INR, and add seats
- Responsive mobile viewport check without horizontal overflow

---

## 4. Coverage Target
- Minimum **80%** meaningful backend line/branch/function coverage measured via `vitest --coverage` (`@vitest/coverage-v8`) against real PostgreSQL execution.
