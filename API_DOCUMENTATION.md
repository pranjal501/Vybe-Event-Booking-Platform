# VYBE — REST API Documentation

Base URL: `/api`  
Content-Type: `application/json`  
Authentication: `Authorization: Bearer <JWT>`

---

## Standard Response & Error Format

### Success Envelope
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Descriptive error message",
    "details": []
  }
}
```

### HTTP Status Codes
- `200 OK`: Successful read, update, login, cancellation, or seat addition
- `201 Created`: Resource created (registration, event, booking)
- `400 Bad Request`: Validation failure, invalid ticket count, past event booking, invalid cancellation state
- `401 Unauthorized`: Missing, expired, or invalid JWT / invalid credentials
- `403 Forbidden`: Insufficient role permissions or booking ownership mismatch
- `404 Not Found`: Missing event or booking resource
- `409 Conflict`: Duplicate email, duplicate `eventCode`, insufficient/sold-out seats, event has confirmed bookings
- `429 Too Many Requests`: Authentication rate limit exceeded

---

## 1. Root & Health Endpoints
- **`GET /`** *(Public)*
  - Returns `200` with `{ name: "VYBE API", tagline, status: "ok", version: "1.0.0", healthEndpoint: "/api/health", databaseHealthEndpoint: "/api/health/database" }`.
- **`GET /api/health`** *(Public)*
  - Verifies API & PostgreSQL connectivity (`SELECT 1`).
  - Returns `200 { success: true, data: { status: "ok", database: "connected", uptimeSeconds, timestamp } }` or `503 DATABASE_UNAVAILABLE`.
- **`GET /api/health/database`** *(Public)*
  - Checks database connectivity and latency without exposing credentials.
  - Returns `200 { success: true, data: { status: "connected", latencyMs, timestamp } }` or `503 DATABASE_UNAVAILABLE`.

---

## 2. Authentication & Email Verification
- **`POST /api/auth/register`**
  - Body: `{ name: string, email: string, password: string }` (`role` is ignored; always `USER`, `emailVerified: false`).
  - Password rules: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number.
  - Creates a 24h SHA-256 hashed verification token in `email_verification_tokens` and dispatches verification email via Nodemailer (or returns clear SMTP status in development).
  - Returns `201` with `{ user, token, emailVerification: { required, emailDelivered, provider, previewUrl } }`.
  - Duplicate email -> `409 Conflict`.
- **`POST /api/auth/login`**
  - Body: `{ email: string, password: string }`.
  - Returns `200` with `{ user, token }`.
  - Invalid credentials -> `401 Unauthorized`; suspended account -> `403 ACCOUNT_SUSPENDED`.
- **`GET /api/auth/me`** *(Authenticated)*
  - Returns `200` with current user profile + booking stats (`totalBookings`, `totalTicketsBooked`, `upcomingBookings`).
- **`POST /api/auth/verify-email`**
  - Body: `{ token: string }`.
  - Hashes token with SHA-256, checks expiration and single-use, sets `emailVerified = true` and `emailVerifiedAt`.
- **`POST /api/auth/resend-verification`** *(Rate-limited)*
  - Body: `{ email: string }`.
  - Invalidates prior unused tokens, creates a new hashed token, sends email if unverified, and returns a generic `200` response without leaking account existence.

---

## 3. Events
- **`GET /api/events`** *(Public)*
  - Query params: `page` (default `1`), `limit` (default `12`, max `50`), `category`, `q`, `name`, `venue`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `sortBy` (`date` | `price`), `sortOrder` (`asc` | `desc`), `upcomingOnly` (`true` | `false`).
  - Returns `{ events: Event[], pagination: { page, limit, total, totalPages } }`.
- **`GET /api/events/search`** *(Public)*
  - Dedicated search & multi-filter endpoint sharing full query capabilities (`q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `sortBy`, `sortOrder`, `page`, `limit`).
- **`GET /api/events/:id`** *(Public)*
  - Returns `200` with event details or `404`.
- **`POST /api/events`** *(Admin only)*
  - Body: `{ eventCode, name, venue, category, description, eventDateTime, ticketPrice, totalSeats, imageUrl }`.
  - Sets `availableSeats = totalSeats`.
  - Duplicate `eventCode` -> `409 Conflict`.
- **`PUT /api/events/:id`** *(Admin only)*
  - Updates event metadata/price/date/totalSeats (maintaining `availableSeats <= totalSeats` and preventing reducing `totalSeats` below booked seat count).
  - Duplicate `eventCode` -> `409 Conflict`.
- **`DELETE /api/events/:id`** *(Admin only)*
  - Rejects with `409 Conflict` if event has any `CONFIRMED` bookings.

---

## 4. Bookings & Seat Management
- **`POST /api/events/:id/book`** *(Authenticated)*
  - Body: `{ tickets: number }` (strict positive integer `>= 1`).
  - Transactional with `FOR UPDATE` row lock: verifies future timestamp, `availableSeats >= tickets`, decrements seats, snapshots `ticketPrice * tickets` into `totalPrice`, creates `CONFIRMED` booking.
  - Returns `201` with created booking + updated event seat summary.
- **`POST /api/events/:id/add-seats`** *(Admin only)*
  - Body: `{ seats: number }` (positive integer `>= 1`, bounded so `totalSeats <= 100000`).
  - Atomically increments both `totalSeats` and `availableSeats` inside transaction.
- **`GET /api/bookings/me`** *(Authenticated)*
  - Returns authenticated user's bookings ordered by `bookedAt desc`, including event details.
- **`POST /api/bookings/:id/cancel`** *(Authenticated, Owner only)*
  - Transactional with `FOR UPDATE` locks: checks ownership (`403`), checks status `CONFIRMED` (`400`), checks event not started (`400`), updates status to `CANCELLED`, sets `cancelledAt`, restores `availableSeats` without exceeding `totalSeats`.
- **`GET /api/bookings`** *(Admin only)*
  - Query params: `bookingId`, `eventId`, `status`, `page`, `limit`.
  - Returns paginated bookings with user summary (`id`, `name`, `email`) and event summary.

---

## 5. Admin Control Center Endpoints *(Admin Only)*
- **`GET /api/admin/dashboard`**
  - Returns summary counters: `totalEvents`, `upcomingEvents`, `totalBookings`, `confirmedBookings`, `confirmedTickets`, `cancelledBookings`, `confirmedRevenue`.
- **`GET /api/admin/analytics?range=7d|30d|90d|all`**
  - Returns full Control Center overview KPIs (`totalUsers`, `verifiedUsers`, `unverifiedUsers`, `suspendedUsers`, `totalEvents`, `upcomingEvents`, `completedEvents`, `totalBookings`, `confirmedBookings`, `cancelledBookings`, `totalTicketsSold`, `availableSeats`, `confirmedRevenue`, `averageBookingValue`, `confirmationRate`) plus time-series, category, status, and top-event chart arrays.
- **`GET /api/admin/system-health`**
  - Returns `apiStatus`, `database` (`status`, `latencyMs`), `uptimeSeconds`, `version`, `serverTime`, safe `environment` metadata, `recentErrors`, and `recentActivity`.
- **`GET /api/admin/activity-logs`**
  - Query params: `q`, `actionType`, `targetEntity`, `page`, `limit`.
  - Returns paginated append-only audit logs with `adminUser` summary.
- **`GET /api/admin/users`**
  - Query params: `q`, `role`, `emailVerified`, `status`, `page`, `limit`.
  - Returns paginated users with `totalBookings` (never `passwordHash`).
- **`GET /api/admin/users/:id`**
  - Returns user profile and full booking history.
- **`PATCH /api/admin/users/:id/role`**
  - Body: `{ role: "USER" | "ADMIN" }`. Rejects self-demotion and removing the last active administrator; logs `USER_ROLE_CHANGED`.
- **`PATCH /api/admin/users/:id/status`**
  - Body: `{ status: "ACTIVE" | "SUSPENDED" }`. Rejects self-suspension and suspending the last active administrator; logs `USER_SUSPENDED` / `USER_REACTIVATED`.
