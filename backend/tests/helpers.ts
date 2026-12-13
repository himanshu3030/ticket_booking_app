import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { bookings, events, users, type UserRole } from "../src/db/schema";

export interface AuthSession {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
  token: string;
}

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
