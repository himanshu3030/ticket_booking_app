import { eq } from "drizzle-orm";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import {
  bookings,
  events,
  users,
  type EventCategory,
  type UserRole,
} from "../src/db/schema";

export interface AuthSession {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
  token: string;
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
}

let eventCounter = 0;

/**
 * Clears all rows in child-before-parent order so every test begins with an empty database.
 */
export async function resetDb(): Promise<void> {
  await db.delete(bookings);
  await db.delete(events);
  await db.delete(users);
}

export async function signup(
  email = "user@example.com",
  password = "password123"
): Promise<AuthSession> {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, password });

  if (res.status !== 201) {
    throw new Error(`signup helper failed (${res.status}): ${JSON.stringify(res.body)}`);
  }

  return res.body as AuthSession;
}

export async function signupAdmin(
  email = "admin@example.com",
  password = "password123"
): Promise<AuthSession> {
  return signup(email, password);
}

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export function eventPayload(
  overrides: Partial<EventPayload> = {}
): EventPayload {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: `Sample Event ${eventCounter}`,
    venue: "Main Auditorium",
    category: "concert",
    startsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    priceCents: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
}

export interface InsertEventOverrides {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date | string;
  priceCents?: number;
  seatsAvailable?: number;
}

export async function insertEvent(overrides: InsertEventOverrides = {}) {
  const base = eventPayload();
  const startsAt =
    overrides.startsAt instanceof Date
      ? overrides.startsAt
      : new Date(overrides.startsAt ?? base.startsAt);

  const [created] = await db
    .insert(events)
    .values({
      code: overrides.code ?? base.code,
      name: overrides.name ?? base.name,
      venue: overrides.venue ?? base.venue,
      category: overrides.category ?? base.category,
      startsAt,
      priceCents: overrides.priceCents ?? base.priceCents,
      seatsAvailable: overrides.seatsAvailable ?? base.seatsAvailable,
    })
    .returning();

  return created;
}

export async function seatsOf(eventId: number): Promise<number> {
  const [row] = await db
    .select({ seatsAvailable: events.seatsAvailable })
    .from(events)
    .where(eq(events.id, eventId));

  if (!row) {
    throw new Error(`Event ${eventId} not found in seatsOf`);
  }

  return row.seatsAvailable;
}
