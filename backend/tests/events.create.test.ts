import request from "supertest";
import app from "../src/app";
import {
  bearer,
  eventPayload,
  resetDb,
  signup,
  signupAdmin,
} from "./helpers";

describe("POST /api/events", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("allows an admin to create an event and returns 201 with the event", async () => {
    const admin = await signupAdmin();
    const payload = eventPayload({
      code: "ROCK-01",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      priceCents: 4500,
      seatsAvailable: 200,
    });

    const res = await request(app)
      .post("/api/events")
      .set(bearer(admin.token))
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      ...payload,
    });
  });

  it("returns 403 for a normal user and 401 when unauthenticated", async () => {
    const user = await signup("alice@example.com");
    const payload = eventPayload();

    const forbiddenRes = await request(app)
      .post("/api/events")
      .set(bearer(user.token))
      .send(payload);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({ error: expect.any(String) });

    const unauthRes = await request(app).post("/api/events").send(payload);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body).toEqual({ error: expect.any(String) });
  });

  it('returns 409 with message \'An event with code "X" already exists\' on duplicate code', async () => {
    const admin = await signupAdmin();
    const first = await request(app)
      .post("/api/events")
      .set(bearer(admin.token))
      .send(eventPayload({ code: "DUPE-99" }));
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post("/api/events")
      .set(bearer(admin.token))
      .send(eventPayload({ code: "DUPE-99" }));

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      error: 'An event with code "DUPE-99" already exists',
    });
  });

  it.each([
    { label: "unknown category", overrides: { category: "festival" } },
    { label: "negative price", overrides: { priceCents: -100 } },
    { label: "fractional seats", overrides: { seatsAvailable: 12.5 } },
    { label: "invalid date", overrides: { startsAt: "not-a-date" } },
    { label: "blank name", overrides: { name: "   " } },
    { label: "missing code", overrides: { code: undefined } },
  ])("returns 400 for $label", async ({ overrides }) => {
    const admin = await signupAdmin();
    const payload: Record<string, unknown> = { ...eventPayload(), ...overrides };
    if (overrides.code === undefined && "code" in overrides) {
      delete payload.code;
    }

    const res = await request(app)
      .post("/api/events")
      .set(bearer(admin.token))
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.any(String) });
    expect(res.body.error.length).toBeGreaterThan(0);
  });
});
