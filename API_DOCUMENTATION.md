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

## 1. Health Check
- **`GET /api/health`**
  - Verifies API & PostgreSQL connectivity (`SELECT 1`).
  - Returns `200 { success: true, data: { status: "ok", database: "connected", timestamp } }`.

---

## 2. Authentication
- **`POST /api/auth/register`**
  - Body: `{ name: string, email: string, password: string }` (note: `role` is ignored/rejected; always `USER`).
  - Password rules: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number.
  - Returns `201` with `{ user: { id, name, email, role, createdAt }, token }`.
  - Duplicate email -> `409 Conflict`.
- **`POST /api/auth/login`**
  - Body: `{ email: string, password: string }`.
  - Returns `200` with `{ user: { id, name, email, role, createdAt }, token }`.
  - Invalid credentials -> `401 Unauthorized`.
- **`GET /api/auth/me`** *(Authenticated)*
  - Returns `200` with current user profile + booking stats (`totalBookings`, `totalTicketsBooked`, `upcomingBookings`).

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

## 5. Admin Dashboard
- **`GET /api/admin/dashboard`** *(Admin only)*
  - Returns:
    - `totalEvents`
    - `upcomingEvents`
    - `totalBookings`
    - `confirmedBookings`
    - `confirmedTickets`
    - `cancelledBookings`
    - `confirmedRevenue` (exact decimal string formatted cleanly)
