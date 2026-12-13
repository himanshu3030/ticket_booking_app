import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app";
import { config } from "../src/config";
import { db } from "../src/db";
import { users } from "../src/db/schema";
import { resetDb } from "./helpers";

describe("POST /api/auth/register", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("registers a user, returns 201 with user + token, and never exposes passwordHash", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "  Alice@Example.com  ",
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      email: "alice@example.com",
      role: "USER",
    });
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(typeof res.body.token).toBe("string");
    expect(res.body.token.length).toBeGreaterThan(0);

    const decoded = jwt.verify(res.body.token, config.jwtSecret) as unknown as {
      sub: number;
      role: string;
      exp: number;
    };
    expect(decoded.sub).toBe(res.body.user.id);
    expect(decoded.role).toBe("USER");
    expect(decoded.exp).toBeDefined();
  });

  it("stores a bcrypt-hashed password in the database rather than plain text", async () => {
    await request(app).post("/api/auth/register").send({
      email: "hashcheck@example.com",
      password: "supersecretpassword",
    });

    const [stored] = await db
      .select()
      .from(users)
      .where(eq(users.email, "hashcheck@example.com"));

    expect(stored).toBeDefined();
    expect(stored.passwordHash).not.toBe("supersecretpassword");
    await expect(
      bcrypt.compare("supersecretpassword", stored.passwordHash)
    ).resolves.toBe(true);
  });

  it("assigns role ADMIN when email is listed in ADMIN_EMAILS", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "  ADMIN@Example.COM ",
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      email: "admin@example.com",
      role: "ADMIN",
    });
  });

  it("returns 409 when registering a duplicate email (case-insensitive)", async () => {
    const first = await request(app).post("/api/auth/register").send({
      email: "bob@example.com",
      password: "password123",
    });
    expect(first.status).toBe(201);

    const duplicate = await request(app).post("/api/auth/register").send({
      email: "BOB@Example.COM",
      password: "password456",
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      error: "An account with this email already exists",
    });
  });

  it.each([
    { label: "invalid email", payload: { email: "not-an-email", password: "password123" } },
    { label: "missing email", payload: { password: "password123" } },
    { label: "password shorter than 8 chars", payload: { email: "c@example.com", password: "short" } },
    { label: "password longer than 128 chars", payload: { email: "c@example.com", password: "a".repeat(129) } },
    { label: "missing password", payload: { email: "c@example.com" } },
  ])("returns 400 with an error message for $label", async ({ payload }) => {
    const res = await request(app).post("/api/auth/register").send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.any(String) });
    expect(res.body.error.length).toBeGreaterThan(0);
  });
});
