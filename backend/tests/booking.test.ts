import { eq } from "drizzle-orm";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { bookings } from "../src/db/schema";
import {
  bearer,
  insertEvent,
  resetDb,
  seatsOf,
  signup,
  signupAdmin,
} from "./helpers";

describe("POST /api/events/:id/book", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns 401 when unauthenticated", async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it("books tickets, returns 201 booking record, and decrements seatsAvailable", async () => {
    const user = await signup("alice@example.com");
    const event = await insertEvent({ priceCents: 2500, seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      userId: user.user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceCents: 7500,
      bookedAt: expect.any(String),
      status: "confirmed",
    });
    expect(Number.isNaN(Date.parse(res.body.bookedAt))).toBe(false);
    await expect(seatsOf(event.id)).resolves.toBe(7);

    const rows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.eventId, event.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].totalPriceCents).toBe(7500);
  });

  it("snapshots totalPriceCents at booking time even if event price changes later", async () => {
    const admin = await signupAdmin();
    const user = await signup("alice@example.com");
    const event = await insertEvent({ priceCents: 3000, seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.totalPriceCents).toBe(6000);

    const updateRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(admin.token))
      .send({ priceCents: 9000 });
    expect(updateRes.status).toBe(200);

    const [stored] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookRes.body.id));
    expect(stored.totalPriceCents).toBe(6000);
  });

  it("allows booking the exact remaining seats and rejects the next booking with 409", async () => {
    const user = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 4 });

    const first = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 4 });
    expect(first.status).toBe(201);
    await expect(seatsOf(event.id)).resolves.toBe(0);

    const next = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });
    expect(next.status).toBe(409);
    expect(next.body).toEqual({ error: "Only 0 seat(s) left for this event" });
    await expect(seatsOf(event.id)).resolves.toBe(0);
  });

  it("returns 409 when requesting more tickets than available and leaves seats unchanged", async () => {
    const user = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 3 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 5 });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Only 3 seat(s) left for this event" });
    await expect(seatsOf(event.id)).resolves.toBe(3);
  });

  it.each([
    { label: "0", body: { tickets: 0 } },
    { label: "-2", body: { tickets: -2 } },
    { label: "1.5", body: { tickets: 1.5 } },
    { label: '"2"', body: { tickets: "2" } },
    { label: "null", body: { tickets: null } },
    { label: "missing", body: {} },
  ])(
    'returns 400 "tickets must be a whole number of at least 1" for $label without changing seats or inserting a booking',
    async ({ body }) => {
      const user = await signup("alice@example.com");
      const event = await insertEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(bearer(user.token))
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: "tickets must be a whole number of at least 1",
      });
      await expect(seatsOf(event.id)).resolves.toBe(10);

      const rows = await db
        .select()
        .from(bookings)
        .where(eq(bookings.eventId, event.id));
      expect(rows).toHaveLength(0);
    }
  );

  it("returns 404 for unknown event and 400 for invalid event id", async () => {
    const user = await signup("alice@example.com");

    const missing = await request(app)
      .post("/api/events/999999/book")
      .set(bearer(user.token))
      .send({ tickets: 1 });
    expect(missing.status).toBe(404);

    const badId = await request(app)
      .post("/api/events/abc/book")
      .set(bearer(user.token))
      .send({ tickets: 1 });
    expect(badId.status).toBe(400);

    const zeroId = await request(app)
      .post("/api/events/0/book")
      .set(bearer(user.token))
      .send({ tickets: 1 });
    expect(zeroId.status).toBe(400);
  });

  it("returns 400 when trying to book an event that has already started", async () => {
    const user = await signup("alice@example.com");
    const pastEvent = await insertEvent({
      startsAt: new Date(Date.now() - 60_000),
      seatsAvailable: 10,
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "This event has already started and cannot be booked",
    });
    await expect(seatsOf(pastEvent.id)).resolves.toBe(10);
  });

  it("prevents overselling when 8 concurrent bookings of 1 ticket target 3 seats", async () => {
    const event = await insertEvent({ seatsAvailable: 3, priceCents: 1000 });
    const users = await Promise.all(
      Array.from({ length: 8 }, (_, i) => signup(`concurrent${i}@example.com`))
    );

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set(bearer(u.token))
          .send({ tickets: 1 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(3);
    expect(conflicts).toHaveLength(5);
    await expect(seatsOf(event.id)).resolves.toBe(0);

    const rows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.eventId, event.id));
    expect(rows).toHaveLength(3);
  });
});
