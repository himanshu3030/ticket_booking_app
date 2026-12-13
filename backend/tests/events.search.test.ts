import request from "supertest";
import app from "../src/app";
import { bearer, insertEvent, resetDb, signup } from "./helpers";

describe("GET /api/events/search", () => {
  beforeEach(async () => {
    await resetDb();
  });

  async function seedFourEvents() {
    const now = Date.now();
    const past = await insertEvent({
      code: "PAST-JAZZ",
      name: "Retro Jazz",
      venue: "Blue Note",
      category: "concert",
      startsAt: new Date(now - 2 * 86_400_000),
      priceCents: 3000,
    });
    const jazzConcert = await insertEvent({
      code: "JAZZ-26",
      name: "Summer Jazz Festival",
      venue: "Grand Hall",
      category: "concert",
      startsAt: new Date(now + 2 * 86_400_000),
      priceCents: 5000,
    });
    const techConf = await insertEvent({
      code: "TS-CONF",
      name: "TypeScript Conf",
      venue: "Convention Center",
      category: "conference",
      startsAt: new Date(now + 5 * 86_400_000),
      priceCents: 15000,
    });
    const sportsMatch = await insertEvent({
      code: "DERBY-1",
      name: "City Derby Match",
      venue: "Grand Stadium",
      category: "sports",
      startsAt: new Date(now + 10 * 86_400_000),
      priceCents: 2000,
    });

    return { past, jazzConcert, techConf, sportsMatch };
  }

  it("returns 401 when unauthenticated", async () => {
    const res = await request(app).get("/api/events/search");
    expect(res.status).toBe(401);
  });

  it("returns all upcoming events sorted soonest first when no filters are given (past event excluded)", async () => {
    const user = await signup("alice@example.com");
    const { jazzConcert, techConf, sportsMatch } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([
      jazzConcert.id,
      techConf.id,
      sportsMatch.id,
    ]);
  });

  it("filters by name (partial, case-insensitive) and still excludes past events", async () => {
    const user = await signup("alice@example.com");
    const { jazzConcert } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({ name: "jAzZ" })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([jazzConcert.id]);
  });

  it("filters by venue (partial, case-insensitive)", async () => {
    const user = await signup("alice@example.com");
    const { jazzConcert, sportsMatch } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({ venue: "grand" })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([
      jazzConcert.id,
      sportsMatch.id,
    ]);
  });

  it("filters by category", async () => {
    const user = await signup("alice@example.com");
    const { techConf } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({ category: "conference" })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([techConf.id]);
  });

  it("filters by inclusive from/to date range", async () => {
    const user = await signup("alice@example.com");
    const { jazzConcert, techConf } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({
        from: jazzConcert.startsAt.toISOString(),
        to: techConf.startsAt.toISOString(),
      })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([
      jazzConcert.id,
      techConf.id,
    ]);
  });

  it("filters by inclusive minPriceCents and maxPriceCents", async () => {
    const user = await signup("alice@example.com");
    const { jazzConcert, sportsMatch } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({ minPriceCents: "2000", maxPriceCents: "5000" })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([
      jazzConcert.id,
      sportsMatch.id,
    ]);
  });

  it("combines multiple filters with AND", async () => {
    const user = await signup("alice@example.com");
    const { sportsMatch } = await seedFourEvents();

    const res = await request(app)
      .get("/api/events/search")
      .query({
        venue: "grand",
        category: "sports",
        maxPriceCents: "3000",
      })
      .set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { id: number }) => e.id)).toEqual([sportsMatch.id]);
  });

  it.each([
    { label: "invalid category", query: { category: "festival" } },
    { label: "invalid from date", query: { from: "not-a-date" } },
    { label: "invalid to date", query: { to: "invalid-date" } },
    { label: "negative minPriceCents", query: { minPriceCents: "-1" } },
    { label: "fractional maxPriceCents", query: { maxPriceCents: "12.5" } },
    { label: "non-numeric minPriceCents", query: { minPriceCents: "abc" } },
  ])("returns 400 for $label", async ({ query }) => {
    const user = await signup("alice@example.com");

    const res = await request(app)
      .get("/api/events/search")
      .query(query)
      .set(bearer(user.token));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});
