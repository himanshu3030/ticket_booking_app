import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app";
import { config } from "../src/config";
import { resetDb, signup } from "./helpers";

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("logs in an existing user and returns 200 with { user, token } without passwordHash", async () => {
    const created = await signup("alice@example.com", "password123");

    const res = await request(app).post("/api/auth/login").send({
      email: "  ALICE@Example.com ",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(created.user);
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(typeof res.body.token).toBe("string");

    const decoded = jwt.verify(res.body.token, config.jwtSecret) as unknown as {
      sub: number;
      role: string;
    };
    expect(decoded.sub).toBe(created.user.id);
    expect(decoded.role).toBe("USER");
  });

  it('returns 401 "Invalid email or password" for wrong password', async () => {
    await signup("alice@example.com", "password123");

    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "wrong-password",
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid email or password" });
  });

  it('returns the exact same 401 "Invalid email or password" message for unknown email', async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "password123",
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid email or password" });
  });

  it("returns 400 for invalid email or missing password", async () => {
    const badEmail = await request(app).post("/api/auth/login").send({
      email: "not-an-email",
      password: "password123",
    });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body).toEqual({ error: expect.any(String) });

    const missingPassword = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
    });
    expect(missingPassword.status).toBe(400);
    expect(missingPassword.body).toEqual({ error: expect.any(String) });
  });
});
