# EventHive — Event Management & Ticket Booking API

EventHive is a RESTful backend API built with **Node.js**, **Express 5**, **TypeScript**, and **PostgreSQL** (`pg`). It provides JWT-based authentication, role-based access control (`attendee` and `organizer`), event lifecycle management, and transactional ticket booking with seat availability tracking.

---

## 🔗 Project Links

- **Live Deployment URL:** https://event-hive-6noub0f8t-rdev3.vercel.app/
- **Interview / Demo Video:** https://drive.google.com/file/d/151JlNF2HtQ7qOiGruuDFh8IHg6b7hVh3/view?usp=sharing
- **Repository:** https://github.com/ranjandeb0/eventhive

---

## ✨ Key Features

- **User Authentication & RBAC:** Secure user registration and login using `bcrypt` password hashing and `jsonwebtoken` (JWT) authentication with role-based middleware (`attendee`, `organizer`).
- **Event Management (Organizer):** Create, update, and delete events with ownership checks, automatic `available_seats` recalculation when `total_seats` changes (preventing reductions below already-sold tickets), and deletion protection when confirmed bookings exist.
- **Event Discovery (Public):** List all events (sorted newest first), filter by keyword (`?search=`) across titles and descriptions, and view detailed event information including organizer details.
- **Transactional Ticket Booking:** Atomic PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) for booking tickets and cancelling bookings, automatically computing total price and updating `available_seats`.
- **Automatic Schema Initialization:** Automatically creates `users`, `events`, and `bookings` tables with constraints on server startup via `initDB()`.

---

## 🛠️ Tech Stack

- **Runtime:** Node.js (ESM)
- **Language:** TypeScript (`tsx` for dev hot reload, `tsup` for production bundling)
- **Framework:** Express v5
- **Database:** PostgreSQL (`pg` connection pool)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcrypt`
- **Environment Config:** `dotenv`
- **Deployment:** Vercel (`@vercel/node` via `vercel.json`)

---

## 📁 Project Structure

```text
EventHive/
├── src/
│   ├── config/
│   │   ├── db.ts                  # PostgreSQL Pool & initDB() table definitions
│   │   └── env.ts                 # Environment variable configuration
│   ├── middleware/
│   │   ├── auth.middleware.ts     # JWT verification & role authorization
│   │   └── error.middleware.ts    # Global error handler
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.interface.ts
│   │   │   ├── auth.route.ts
│   │   │   └── auth.service.ts
│   │   ├── event/
│   │   │   ├── event.controller.ts
│   │   │   ├── event.interface.ts
│   │   │   ├── event.route.ts
│   │   │   └── event.service.ts
│   │   └── booking/
│   │       ├── booking.controller.ts
│   │       ├── booking.interface.ts
│   │       ├── booking.route.ts
│   │       └── booking.service.ts
│   ├── types/
│   │   ├── express.d.ts           # Express Request.user augmentation
│   │   └── index.ts               # Shared ApiResponse, Role, USER_ROLE, JWTPayload types
│   ├── utils/
│   │   └── sendResponse.ts        # Standardized JSON response helper
│   ├── app.ts                     # Express app, middleware & route mounting
│   └── server.ts                  # Database init & HTTP server startup
├── .env.example
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
└── README.md
```

---

## 🚀 Setup Instructions

### Prerequisites

- **Node.js** (v18+ recommended)
- **PostgreSQL** (local instance or hosted service such as Neon, Supabase, or Railway)

### 1. Clone the Repository

```bash
git clone https://github.com/ranjandeb0/eventhive.git
cd eventhive
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root by copying [`.env.example`](.env.example) (or using the template below).

```bash
cp .env.example .env
```

#### `.env.example`

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=my_super_secret_jwt_key
JWT_EXPIRES_IN=3d
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port number the Express server listens on | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/eventhive` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | `your_super_secret_jwt_key` |
| `JWT_EXPIRES_IN` | Token expiration duration (`ms` format) | `3d` |

### 4. Start the Server

Make sure your PostgreSQL database exists and is running. On startup, `initDB()` automatically creates the `users`, `events`, and `bookings` tables if they do not already exist.

**Development mode (with hot reload):**

```bash
npm run dev
```

**Production build & start:**

```bash
npm run build
npm start
```

`npm run build` bundles `src/server.ts` into `dist/server.js` using `tsup` (also used by `vercel.json` for Vercel deployment).

You should see `Server initiated` in the console, and the API will be available at:

```text
http://localhost:5000
```

---

## 🗄️ Database Schema

| Table | Key Columns & Constraints |
| :--- | :--- |
| `users` | `id` (PK), `name`, `email` (UNIQUE), `password` (hashed), `role`, `created_at`, `updated_at` |
| `events` | `id` (PK), `title`, `description`, `category`, `date`, `location`, `total_seats` (`> 0`), `available_seats` (`0 <= available_seats <= total_seats`), `price` (`DECIMAL(10,2)`), `organizer_id` (FK -> `users.id` ON DELETE CASCADE), `created_at`, `updated_at` |
| `bookings` | `id` (PK), `event_id` (FK -> `events.id` ON DELETE CASCADE), `attendee_id` (FK -> `users.id` ON DELETE CASCADE), `tickets_booked` (`> 0`), `total_price` (`DECIMAL(12,2)`), `status` (`confirmed` \| `cancelled`, default `confirmed`), `created_at`, `updated_at` |

---

## 📡 API Documentation

### Base URL

- **Production:** `https://event-hive-6noub0f8t-rdev3.vercel.app`
- **Local:** `http://localhost:5000`
- **API Prefix:** `/api/v1`

### Authentication Header

Protected endpoints require a JWT passed in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

### Standard Response Structure

All endpoints return JSON in the following format:

```json
{
  "success": true,
  "message": "Descriptive status message",
  "data": {}
}
```

When an error with enumerable properties occurs, an `error` object may also be included. Unhandled errors are routed through the global error handler (`sendResponse`) and return HTTP `500` with `{ "success": false, "message": "..." }` (plus `error` when enumerable properties are present).

---

### Endpoint Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Health / welcome check |
| `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and receive JWT |
| `POST` | `/api/v1/events` | Organizer | Create a new event |
| `GET` | `/api/v1/events` | Public | List all events (supports `?search=`) |
| `GET` | `/api/v1/events/:id` | Public | Get single event with organizer details |
| `PUT` | `/api/v1/events/:id` | Organizer (Owner) | Update an existing event |
| `DELETE` | `/api/v1/events/:id` | Organizer (Owner) | Delete an event (if no confirmed bookings) |
| `POST` | `/api/v1/bookings` | Attendee / Organizer | Book tickets for an event |
| `GET` | `/api/v1/bookings` | Attendee / Organizer | Get authenticated user's bookings |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Attendee / Organizer (Owner) | Cancel a booking and restore seats |

---

### 1. Health Check

#### `GET /`

Checks whether the API server is running.

- **Access:** Public
- **Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Welcome to Event Hive"
}
```

---

### 2. Authentication Endpoints (`/api/v1/auth`)

#### `POST /api/v1/auth/signup`

Registers a new user account with a `bcrypt`-hashed password.

- **Access:** Public
- **Request Body:**

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | Yes | Full name of the user |
| `email` | `string` | Yes | Unique email address |
| `password` | `string` | Yes | Plain-text password (hashed before storage) |
| `role` | `string` | No | `"attendee"` or `"organizer"` (defaults to `"attendee"`) |

```json
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "StrongPassword123",
  "role": "organizer"
}
```

- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "role": "organizer",
    "created_at": "2026-12-02T01:00:00.000Z",
    "updated_at": "2026-12-02T01:00:00.000Z"
  }
}
```

- **Error Responses:**
  - `409 Conflict`: Email already registered (`"Email already registered"`).
  - `400 Bad Request`: Validation or database constraint error.

---

#### `POST /api/v1/auth/login`

Authenticates a user and returns a signed JWT along with basic user info.

- **Access:** Public
- **Request Body:**

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `email` | `string` | Yes | Registered email address |
| `password` | `string` | Yes | Account password |

```json
{
  "email": "alice@example.com",
  "password": "StrongPassword123"
}
```

- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "role": "organizer"
    }
  }
}
```

- **Error Responses:**
  - `401 Unauthorized`: Invalid email or password (`"Invalid email or password"`).
  - `400 Bad Request`: Validation failure.

---

### 3. Event Endpoints (`/api/v1/events`)

#### `POST /api/v1/events`

Creates a new event owned by the authenticated organizer. `available_seats` is automatically initialized to `total_seats`.

- **Access:** Protected (`organizer` only)
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:**

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | Yes | Event title |
| `description` | `string` | Yes | Detailed event description |
| `category` | `string` | Yes | Event category (e.g., `"Technology"`, `"Music"`) |
| `date` | `string` | Yes | Event date/time in ISO 8601 format |
| `location` | `string` | Yes | Venue or online location |
| `total_seats` | `number` | Yes | Total seat capacity (must be `> 0`) |
| `price` | `number` | Yes | Price per ticket |

```json
{
  "title": "TypeScript Backend Summit",
  "description": "Deep dive into scalable Node.js and PostgreSQL architectures.",
  "category": "Technology",
  "date": "2027-03-15T10:00:00.000Z",
  "location": "Dhaka Convention Center",
  "total_seats": 150,
  "price": 49.99
}
```

- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Backend Summit",
    "description": "Deep dive into scalable Node.js and PostgreSQL architectures.",
    "category": "Technology",
    "date": "2027-03-15T10:00:00.000Z",
    "location": "Dhaka Convention Center",
    "total_seats": 150,
    "available_seats": 150,
    "price": "49.99",
    "organizer_id": 1,
    "created_at": "2026-12-02T01:05:00.000Z",
    "updated_at": "2026-12-02T01:05:00.000Z"
  }
}
```

- **Error Responses:**
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Authenticated user is not an `organizer`.
  - `400 Bad Request`: Validation or database constraint failure.

---

#### `GET /api/v1/events`

Retrieves all events ordered by `created_at DESC`. Supports optional case-insensitive keyword filtering on `title` and `description`.

- **Access:** Public
- **Query Parameters:**

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `search` | `string` | No | Filter events where `title` or `description` matches (`ILIKE %search%`) |

Example: `GET /api/v1/events?search=typescript`

- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Backend Summit",
      "description": "Deep dive into scalable Node.js and PostgreSQL architectures.",
      "category": "Technology",
      "date": "2027-03-15T10:00:00.000Z",
      "location": "Dhaka Convention Center",
      "total_seats": 150,
      "available_seats": 150,
      "price": "49.99",
      "organizer_id": 1,
      "created_at": "2026-12-02T01:05:00.000Z",
      "updated_at": "2026-12-02T01:05:00.000Z"
    }
  ]
}
```

---

#### `GET /api/v1/events/:id`

Retrieves a single event by its ID along with embedded organizer details.

- **Access:** Public
- **Path Parameters:**
  - `id` (`number`, required) — Event ID
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Backend Summit",
    "description": "Deep dive into scalable Node.js and PostgreSQL architectures.",
    "category": "Technology",
    "date": "2027-03-15T10:00:00.000Z",
    "location": "Dhaka Convention Center",
    "total_seats": 150,
    "available_seats": 150,
    "price": "49.99",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Alice Johnson",
      "email": "alice@example.com"
    },
    "created_at": "2026-12-02T01:05:00.000Z",
    "updated_at": "2026-12-02T01:05:00.000Z"
  }
}
```

- **Error Responses:**
  - `400 Bad Request`: `"Id must be a number"`.
  - `404 Not Found`: `"Event not found"`.

---

#### `PUT /api/v1/events/:id`

Updates an existing event. Only the organizer who created the event can update it. Supports partial updates using `COALESCE`.

If `total_seats` is updated, `available_seats` is automatically adjusted by the seat difference (`available_seats + new_total_seats - old_total_seats`). Attempting to reduce `total_seats` below the number of tickets already sold violates the `valid_available_counts` constraint and is rejected with `400 Bad Request`.

- **Access:** Protected (`organizer` only, event owner)
- **Headers:** `Authorization: Bearer <token>`
- **Path Parameters:**
  - `id` (`number`, required) — Event ID
- **Request Body** (at least one updatable field required):

```json
{
  "location": "Grand Ballroom, Dhaka",
  "price": 59.99
}
```

- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Backend Summit",
    "description": "Deep dive into scalable Node.js and PostgreSQL architectures.",
    "category": "Technology",
    "date": "2027-03-15T10:00:00.000Z",
    "location": "Grand Ballroom, Dhaka",
    "total_seats": 150,
    "available_seats": 150,
    "price": "59.99",
    "organizer_id": 1,
    "created_at": "2026-12-02T01:05:00.000Z",
    "updated_at": "2026-12-02T01:15:00.000Z"
  }
}
```

- **Error Responses:**
  - `400 Bad Request`: Empty request body, non-numeric ID, or `"The new total is lower than the tickets already sold"` (when reducing `total_seats` below already-booked tickets).
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Caller is not an `organizer` or not the event owner (`"Only the owner can update event information"`).
  - `404 Not Found`: `"Event not found"`.

---

#### `DELETE /api/v1/events/:id`

Deletes an event. Only the event's organizer can delete it, and deletion is blocked if the event has any `confirmed` bookings.

- **Access:** Protected (`organizer` only, event owner)
- **Headers:** `Authorization: Bearer <token>`
- **Path Parameters:**
  - `id` (`number`, required) — Event ID
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

- **Error Responses:**
  - `400 Bad Request`: Non-numeric ID or `"This event has confirmed bookings"`.
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Caller is not an `organizer` or not the event owner (`"Only the owner can delete this event"`).
  - `404 Not Found`: `"Event not found"`.

---

### 4. Booking Endpoints (`/api/v1/bookings`)

#### `POST /api/v1/bookings`

Books one or more tickets for an upcoming event inside a database transaction. Automatically calculates `total_price`, sets status to `confirmed`, and decrements `available_seats`.

- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <token>`
- **Business Rules:**
  - Event must exist (`404`).
  - Organizers cannot book their own events (`403`).
  - Event date must be in the future (`400`).
  - Requested `tickets_booked` must not exceed `available_seats` (`400`) and must be `> 0`.
- **Request Body:**

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `event_id` | `number` | Yes | ID of the event to book |
| `tickets_booked` | `number` | Yes | Number of tickets to reserve (`> 0`) |

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "119.98",
    "status": "confirmed",
    "created_at": "2026-12-02T01:20:00.000Z",
    "updated_at": "2026-12-02T01:20:00.000Z"
  }
}
```

- **Error Responses:**
  - `400 Bad Request`: Past event, insufficient seats, or invalid input.
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Organizer attempting to book their own event.
  - `404 Not Found`: `"Event not found"`.

---

#### `GET /api/v1/bookings`

Retrieves all bookings made by the authenticated user, ordered by `created_at DESC`, with nested event summary details.

- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Backend Summit",
        "date": "2027-03-15T10:00:00.000Z",
        "location": "Grand Ballroom, Dhaka"
      },
      "tickets_booked": 2,
      "total_price": "119.98",
      "status": "confirmed",
      "created_at": "2026-12-02T01:20:00.000Z"
    }
  ]
}
```

- **Error Responses:**
  - `401 Unauthorized`: Missing or invalid token.

---

#### `PATCH /api/v1/bookings/:id/cancel`

Cancels an existing booking owned by the authenticated user inside a database transaction and restores `tickets_booked` back to the event's `available_seats`.

- **Access:** Protected (`attendee` or `organizer`, booking owner)
- **Headers:** `Authorization: Bearer <token>`
- **Path Parameters:**
  - `id` (`number`, required) — Booking ID
- **Business Rules:**
  - Booking must exist (`404`).
  - Event date must not have already passed (`400`).
  - Caller must own the booking (`403`).
  - Booking must not already be cancelled (`409`).
- **Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "119.98",
    "status": "cancelled",
    "created_at": "2026-12-02T01:20:00.000Z",
    "updated_at": "2026-12-02T01:25:00.000Z"
  }
}
```

- **Error Responses:**
  - `400 Bad Request`: Non-numeric booking ID or `"Event already passed"`.
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: `"Booking belongs to another user"`.
  - `404 Not Found`: `"Booking not found"`.
  - `409 Conflict`: `"Booking already cancelled"`.
