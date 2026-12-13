import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { config } from "../src/config";
import { authenticate, requireAdmin } from "../src/middleware/auth";
import { errorHandler } from "../src/middleware/errorHandler";
import { bearer, resetDb, signup, signupAdmin } from "./helpers";

function createMiddlewareTestApp() {
  const testApp = express();
  testApp.get("/protected", authenticate, (_req, res) => {
    res.status(200).json({ user: res.locals.user });
  });
  testApp.get("/admin-only", authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ ok: true });
  });
  testApp.get("/boom", () => {
    throw new Error("database connection string leaked");
  });
  testApp.use(errorHandler);
  return testApp;
}

describe("Auth middleware (authenticate & requireAdmin)", () => {
  const testApp = createMiddlewareTestApp();

  beforeEach(async () => {
    await resetDb();
  });

  it("returns 401 when no Authorization header is provided", async () => {
    const res = await request(testApp).get("/protected");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  it("returns 401 for malformed Authorization header or garbage token", async () => {
    const badScheme = await request(testApp)
      .get("/protected")
      .set("Authorization", "Basic abc123");
    expect(badScheme.status).toBe(401);

    const garbage = await request(testApp)
      .get("/protected")
      .set(bearer("not.a.valid.jwt"));
    expect(garbage.status).toBe(401);
    expect(garbage.body).toEqual({ error: expect.any(String) });

    const emptyBearer = await request(testApp)
      .get("/protected")
      .set("Authorization", "Bearer   ");
    expect(emptyBearer.status).toBe(401);

    const badClaims = jwt.sign(
      { sub: "not-a-number", role: "SUPERADMIN" },
      config.jwtSecret
    );
    const badClaimsRes = await request(testApp)
      .get("/protected")
      .set(bearer(badClaims));
    expect(badClaimsRes.status).toBe(401);
  });

  it("masks unexpected internal errors as 500 without leaking details", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await request(testApp).get("/boom");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Internal server error" });
    } finally {
      spy.mockRestore();
    }
  });

  it("allows valid JWT and attaches user { id, role } to res.locals", async () => {
    const { user, token } = await signup("alice@example.com");

    const res = await request(testApp).get("/protected").set(bearer(token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: user.id, role: "USER" },
    });
  });

  it("requireAdmin returns 403 for normal USER and 200 for ADMIN", async () => {
    const normal = await signup("alice@example.com");
    const admin = await signupAdmin();

    const denied = await request(testApp)
      .get("/admin-only")
      .set(bearer(normal.token));
    expect(denied.status).toBe(403);
    expect(denied.body).toEqual({ error: expect.any(String) });

    const allowed = await request(testApp)
      .get("/admin-only")
      .set(bearer(admin.token));
    expect(allowed.status).toBe(200);
    expect(allowed.body).toEqual({ ok: true });
  });
});
