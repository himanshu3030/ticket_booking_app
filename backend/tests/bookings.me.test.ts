import { eq } from "drizzle-orm";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { bookings, events } from "../src/db/schema";
import { bearer, insertEvent, resetDb, signup } from "./helpers";

describe("GET /api/bookings/me", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await request(app).get("/api/bookings/me");
    expect(res.status).toBe(401);
  });

  it("returns an empty array for a new user with no bookings", async () => {
    const alice = await signup("alice@example.com");

    const res = await request(app)
      .get("/api/bookings/me")
      .set(bearer(alice.token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns only the caller's bookings, newest first, with event details and computed canCancel", async () => {
    const alice = await signup("alice@example.com");
    const bob = await signup("bob@example.com");

    const upcoming1 = await insertEvent({
      code: "EVT-A",
      name: "Jazz Night",
      venue: "Hall A",
      category: "concert",
      priceCents: 2500,
      seatsAvailable: 20,
    });
    const upcoming2 = await insertEvent({
      code: "EVT-B",
      name: "Dev Summit",
      venue: "Center B",
      category: "conference",
      priceCents: 4000,
      seatsAvailable: 20,
    });
    const startedEvent = await insertEvent({
      code: "EVT-C",
      name: "Morning Match",
      venue: "Stadium C",
      category: "sports",
      priceCents: 1500,
      seatsAvailable: 20,
    });

    const firstRes = await request(app)
      .post(`/api/events/${upcoming1.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 2 });
    expect(firstRes.status).toBe(201);

    const cancelledRes = await request(app)
      .post(`/api/events/${upcoming2.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 1 });
    expect(cancelledRes.status).toBe(201);

    await request(app)
      .post(`/api/bookings/${cancelledRes.body.id}/cancel`)
      .set(bearer(alice.token));

    const startedRes = await request(app)
      .post(`/api/events/${startedEvent.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 3 });
    expect(startedRes.status).toBe(201);

    // Bob's booking must never appear in Alice's list.
    const bobRes = await request(app)
      .post(`/api/events/${upcoming1.id}/book`)
      .set(bearer(bob.token))
      .send({ tickets: 1 });
    expect(bobRes.status).toBe(201);

    // Ensure deterministic newest-first ordering via distinct bookedAt timestamps.
    const now = Date.now();
    await db
      .update(bookings)
      .set({ bookedAt: new Date(now - 30_000) })
      .where(eq(bookings.id, firstRes.body.id));
    await db
      .update(bookings)
      .set({ bookedAt: new Date(now - 20_000) })
      .where(eq(bookings.id, cancelledRes.body.id));
    await db
      .update(bookings)
      .set({ bookedAt: new Date(now - 10_000) })
      .where(eq(bookings.id, startedRes.body.id));

    // Move startedEvent into the past so its canCancel becomes false.
    await db
      .update(events)
      .set({ startsAt: new Date(now - 5_000) })
      .where(eq(events.id, startedEvent.id));

    const meRes = await request(app)
      .get("/api/bookings/me")
      .set(bearer(alice.token));

    expect(meRes.status).toBe(200);
    expect(meRes.body).toHaveLength(3);
    expect(meRes.body.map((b: { id: number }) => b.id)).toEqual([
      startedRes.body.id,
      cancelledRes.body.id,
      firstRes.body.id,
    ]);

    expect(meRes.body[0]).toMatchObject({
      id: startedRes.body.id,
      userId: alice.user.id,
      eventId: startedEvent.id,
      tickets: 3,
      totalPriceCents: 4500,
      status: "confirmed",
      canCancel: false,
      event: {
        id: startedEvent.id,
        code: "EVT-C",
        name: "Morning Match",
        venue: "Stadium C",
        category: "sports",
        startsAt: expect.any(String),
      },
    });

    expect(meRes.body[1]).toMatchObject({
      id: cancelledRes.body.id,
      status: "cancelled",
      canCancel: false,
      event: {
        id: upcoming2.id,
        code: "EVT-B",
        name: "Dev Summit",
        venue: "Center B",
        category: "conference",
      },
    });

    expect(meRes.body[2]).toMatchObject({
      id: firstRes.body.id,
      status: "confirmed",
      canCancel: true,
      event: {
        id: upcoming1.id,
        code: "EVT-A",
        name: "Jazz Night",
        venue: "Hall A",
        category: "concert",
      },
    });
  });
});
