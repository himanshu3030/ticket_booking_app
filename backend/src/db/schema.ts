import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const USER_ROLES = ["USER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const BOOKING_STATUSES = ["confirmed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: USER_ROLES }).notNull().default("USER"),
});

export const events = sqliteTable(
  "events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    venue: text("venue").notNull(),
    category: text("category", { enum: EVENT_CATEGORIES }).notNull(),
    // Store timestamps as integer milliseconds for consistent SQL comparisons across timezones.
    startsAt: integer("starts_at", { mode: "timestamp_ms" }).notNull(),
    // Store money as integer cents to avoid floating-point rounding bugs.
    priceCents: integer("price_cents").notNull(),
    seatsAvailable: integer("seats_available").notNull(),
  },
  (table) => [index("events_starts_at_idx").on(table.startsAt)]
);

export const bookings = sqliteTable(
  "bookings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id),
    tickets: integer("tickets").notNull(),
    totalPriceCents: integer("total_price_cents").notNull(),
    bookedAt: integer("booked_at", { mode: "timestamp_ms" }).notNull(),
    status: text("status", { enum: BOOKING_STATUSES })
      .notNull()
      .default("confirmed"),
  },
  (table) => [index("bookings_user_id_idx").on(table.userId)]
);
