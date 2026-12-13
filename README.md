# Ticketbox — Event Ticket Booking System

Full-stack Event Ticket Booking System built with strict Red-Green-Refactor TDD on the backend API and a custom ticket-inspired React + Tailwind CSS v4 frontend.

## Overview

Ticketbox lets attendees browse and search upcoming events, book tickets with live seat validation, and cancel upcoming bookings, while giving admins tools to create, edit, delete, and add seats to events.

### Features

- **Authentication & RBAC:** Email/password registration and login with `bcryptjs` hashing, 7-day JWT authentication, and automatic `ADMIN` role assignment via `ADMIN_EMAILS`.
- **Event Discovery & Search:** Upcoming events sorted chronologically with debounced multi-filter search (`name`, `venue`, `category`, inclusive date range, and price range in rupees/cents).
- **Concurrency-Safe Booking:** Single `BEGIN IMMEDIATE` SQLite transaction with a conditional seat decrement (`WHERE id = ? AND seats_available >= ? AND starts_at > now`) preventing overselling under concurrent requests, plus price-at-booking snapshots (`totalPriceCents`).
- **Booking History & Cancellation:** Personal booking timeline (`GET /api/bookings/me`) with computed `canCancel`, idempotent cancellation guarded by `WHERE status = 'confirmed'`, and atomic seat restoration.
- **Admin Console:** Create, edit, top up seats atomically, and delete events (cleaning up dependent bookings in one transaction).

### Tech Stack

- **Backend:** Node.js 22, TypeScript 5.9, Express 5, SQLite file DB via Drizzle ORM + `@libsql/client`, Zod, `jsonwebtoken`, `bcryptjs`, Jest 29 + `ts-jest` + Supertest.
- **Frontend:** React 19, Vite 6, React Router v6, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest + React Testing Library.

## Project Structure

```text
ticket_booking_app/
├── backend/
│   ├── drizzle/                # Generated SQLite migrations
│   ├── src/
│   │   ├── config.ts           # Environment config (PORT, DATABASE_URL, JWT_SECRET, ADMIN_EMAILS)
│   │   ├── errors.ts           # AppError + HTTP helpers & SQLite unique error check
│   │   ├── validation.ts       # Zod schemas & strict input/id parsers
│   │   ├── db/                 # Drizzle schema, libsql client, migration runner, seed script
│   │   ├── middleware/         # JWT authenticate, requireAdmin, JSON errorHandler
│   │   ├── services/           # Business rules (authService, eventService, bookingService)
│   │   ├── routes/             # Thin Express routers (auth, events, bookings)
│   │   ├── app.ts              # Express app configuration (does not listen)
│   │   └── server.ts           # Runs migrations then starts HTTP server
│   └── tests/                  # Jest + Supertest integration & concurrency tests
├── frontend/
│   ├── src/
│   │   ├── api.js              # Fetch wrapper + endpoint functions + 401 handler
│   │   ├── auth.jsx            # AuthProvider / useAuth (localStorage persistence)
│   │   ├── toast.jsx           # ToastProvider / useToast (aria-live notifications)
│   │   ├── lib/format.js       # Money (INR), en-IN date/time, round-trip local input helpers
│   │   ├── components/         # Navbar, Modal, EventCard, BookModal, EventForm, ui primitives
│   │   └── pages/              # AuthPage, EventsPage, BookingsPage, AdminPage
│   └── index.html / index.css  # Google Fonts + Tailwind v4 @theme tokens
├── docs/
│   ├── backend-test-report.txt
│   ├── event-ticket-booking.postman_collection.json
│   └── screenshots/
└── prompts/                    # Unedited AI session exports
```

## Local Setup

### 1. Backend (`http://localhost:3000`)

```bash
cd backend
npm install
cp .env.example .env
npm run db:migrate
npm run seed
npm run dev
```

Default `.env.example` settings:
- `PORT=3000`
- `DATABASE_URL=file:./dev.db` (or your Turso `libsql://...` URL)
- `DATABASE_AUTH_TOKEN=` (leave empty for local SQLite file; required for Turso)
- `JWT_SECRET=dev-only-jwt-secret` (required when `NODE_ENV=production`)
- `ADMIN_EMAILS=admin@example.com`

Seeded demo logins (safe to re-run `npm run seed`):
- **Admin:** `admin@example.com` / `admin12345`
- **User:** `user@example.com` / `user12345`

Production build & run:

```bash
cd backend
npm run build
npm start
```

### 2. Frontend (`http://localhost:5173`)

With the backend running on port `3000`, open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Vite proxies `/api` requests to `http://localhost:3000` in development. Set `VITE_API_URL` in `frontend/.env` when pointing to a deployed backend.

Production build:

```bash
cd frontend
npm run build
```

## Running Tests

### Backend Tests (Jest + Supertest)

Backend tests run sequentially (`--runInBand`) against an isolated SQLite file (`test.db`) recreated and migrated in `globalSetup`:

```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Unit Tests (Vitest)

Testing effort focused primarily on backend business logic, validation, and concurrency. On the frontend, unit tests cover `src/lib/format.js` (9 tests via Vitest), while UI flows and responsive views were verified manually against the running backend:

```bash
cd frontend
npm test
```

## Test Report

Full backend coverage output is saved in [docs/backend-test-report.txt](docs/backend-test-report.txt).

| Metric | Result |
|---|---|
| Test Suites | 12 passed, 12 total |
| Tests | 86 passed, 86 total (including 8-way concurrent booking race) |
| Statements | 91.98% |
| Branches | 77.47% |
| Functions | 94.91% |
| Lines | 91.96% |

## API Endpoints

All routes are mounted under `/api`, accept/return JSON, and report errors as `{ "error": "message" }`. A Postman v2.1 collection covering all endpoints is available at [docs/event-ticket-booking.postman_collection.json](docs/event-ticket-booking.postman_collection.json).

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check (`{ "status": "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new account; returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Log in; returns `{ user, token }` |
| `GET` | `/api/events` | User | List upcoming events sorted soonest first |
| `GET` | `/api/events/search` | User | Search upcoming events (`name`, `venue`, `category`, `from`, `to`, `minPriceCents`, `maxPriceCents`) |
| `POST` | `/api/events` | Admin | Create an event with a unique `code` |
| `PUT` | `/api/events/:id` | Admin | Update event fields |
| `DELETE` | `/api/events/:id` | Admin | Delete an event and its bookings in one transaction |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats (`{ seats }`) |
| `POST` | `/api/events/:id/book` | User | Book tickets atomically (`{ tickets }`); snapshots `totalPriceCents` |
| `GET` | `/api/bookings/me` | User | List caller's bookings newest first with `event` details and `canCancel` |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel an upcoming confirmed booking and return seats atomically |

## Design Notes

- **Ticket Metaphor:** Each event card renders as a two-part ticket with details on the left and a tear-off date stub on the right separated by a dashed perforation line and half-circle notches.
- **Typography & Palette:** `Bricolage Grotesque` for headings/numbers and `Instrument Sans` for body copy, paired with `#17142b` ink, `#f2f0fa` cool paper, `#5b3df5` signal indigo, `#e8384f` coral (`#c22138` for AA small text/danger buttons), `#0b8f77` teal (`#08725f` for AA pills), and `#f5a000` marigold.
- **Accessibility & Motion:** Keyboard focus trapping and `Escape` dismissal in dialogs, skip-to-content link, `aria-live="polite"` toast notifications, WCAG AA text contrast, and `prefers-reduced-motion` support.

## Screenshots

Save screenshots in `docs/screenshots/` using the filenames below:

- **Login:** ![Login](docs/screenshots/01-login.png)
- **Register:** ![Register](docs/screenshots/02-register.png)
- **Dashboard:** ![Events Dashboard](docs/screenshots/03-dashboard.png)
- **Filters Open:** ![Filters Open](docs/screenshots/04-filters-open.png)
- **Booking Dialog:** ![Booking Dialog](docs/screenshots/05-booking-dialog.png)
- **Sold-Out Card:** ![Sold-Out Card](docs/screenshots/06-sold-out-card.png)
- **My Bookings:** ![My Bookings](docs/screenshots/07-my-bookings.png)
- **Admin Console:** ![Admin Console](docs/screenshots/08-admin-console.png)
- **Mobile View (360px):** ![Mobile View](docs/screenshots/09-mobile-view.png)

## Live Demo (Optional)

<!-- TODO: Add deployed frontend and backend URLs if deployed, or remove this section before submitting -->

## My AI Usage

<!-- Fill in this section in your own words before submitting -->

### Tools Used
- Which AI assistant(s) / IDE tools did I use?

### How I Used AI
- **Backend (TDD & API):** How did I direct the Red-Green-Refactor loop and verify each failing/passing step?
- **Frontend (Components & Styling):** How did I structure the prompts, review the generated UI, and check responsiveness/accessibility?
- **Debugging & Verification:** What bugs or issues came up (e.g., environment/tooling, type errors, validation edge cases) and how were they diagnosed?

### What I Wrote or Changed Myself
- Which specs, prompts, manual checks, git commits, or code edits did I author or adjust directly?

### What AI Got Wrong and How I Caught It
- Give a concrete example where an AI suggestion needed correction (e.g., missing file/path, type mismatch, contrast/layout issue) and how I spotted and fixed it.

### Reflection & What I Would Do Differently
- How did strict TDD + small-step commits affect speed, code quality, and confidence?
- What would I change in my workflow next time?
