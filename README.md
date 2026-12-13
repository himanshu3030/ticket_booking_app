# Event Ticket Booking System

Full-stack Event Ticket Booking System built using strict Red-Green-Refactor TDD.

## Backend API

The backend is a RESTful API built with **Node.js 22**, **TypeScript 5.9**, **Express 5**, **SQLite** (via **Drizzle ORM** + `@libsql/client`), **Zod**, **JWT** (`jsonwebtoken`), and **bcryptjs**.

### Key Capabilities

- User registration & login with bcrypt password hashing and 7-day JWT authentication (`USER` and `ADMIN` roles via `ADMIN_EMAILS`).
- Admin event management (create, update, delete with cascading booking cleanup, and atomic seat additions) enforcing unique event codes.
- Upcoming event listing and multi-filter search (`name`, `venue`, `category`, `from`/`to` date range, `minPriceCents`/`maxPriceCents`).
- Transactional ticket booking with conditional seat decrement (`BEGIN IMMEDIATE` + conditional `UPDATE`) to prevent overselling under concurrent requests, price-at-booking snapshots, personal booking history, and idempotent cancellation that returns seats atomically.

### Backend Setup & Running Locally

Run commands from the repository root (or inside `backend/`):

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Defaults in `.env.example`:
   - `PORT=3000`
   - `DATABASE_URL=file:./dev.db`
   - `JWT_SECRET=dev-only-jwt-secret` (required when `NODE_ENV=production`)
   - `ADMIN_EMAILS=admin@example.com`

3. **Apply database migrations**
   ```bash
   npm run db:migrate
   ```

4. **Seed demo data (safe to run multiple times)**
   ```bash
   npm run seed
   ```
   Creates:
   - Admin: `admin@example.com` / `admin12345`
   - User: `user@example.com` / `user12345`
   - 6 upcoming events across `concert`, `conference`, `sports`, and `theatre` (including one low-seat event with 3 seats and one free event).

5. **Run the server**
   - Development (auto-reload):
     ```bash
     npm run dev
     ```
   - Production build & start:
     ```bash
     npm run build
     npm start
     ```

### Running Tests & Coverage

Tests run sequentially (`--runInBand`) against an isolated SQLite file (`test.db`) migrated in `globalSetup`:

```bash
cd backend
npm test
npm run test:coverage
```

See [docs/backend-test-report.txt](docs/backend-test-report.txt) for the latest coverage report (12 suites, 86 tests, 91.96% line coverage).

### API Endpoints

All routes are mounted under `/api` and return JSON. Errors use `{ "error": "message" }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check (`{ "status": "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new user; returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Authenticate user; returns `{ user, token }` |
| `GET` | `/api/events` | User | List upcoming events sorted soonest first |
| `GET` | `/api/events/search` | User | Filter upcoming events (`name`, `venue`, `category`, `from`, `to`, `minPriceCents`, `maxPriceCents`) |
| `POST` | `/api/events` | Admin | Create a new event (unique `code`) |
| `PUT` | `/api/events/:id` | Admin | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event and its bookings in one transaction |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats to an event (`{ seats }`) |
| `POST` | `/api/events/:id/book` | User | Book tickets atomically (`{ tickets }`); snapshots `totalPriceCents` |
| `GET` | `/api/bookings/me` | User | List caller's bookings newest first with `event` details and `canCancel` |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel an upcoming confirmed booking and return seats atomically |

## Screenshots

<!-- TODO: Add screenshots of the final application in action -->

## My AI Usage

<!-- TODO: Describe which AI tools you used, how you used them, and your reflection on how AI impacted your workflow -->
