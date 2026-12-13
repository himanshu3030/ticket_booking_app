import { eq } from "drizzle-orm";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { events } from "../src/db/schema";
import {
  bearer,
  insertEvent,
  resetDb,
  seatsOf,
  signup,
} from "./helpers";

describe("POST /api/bookings/:id/cancel", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await request(app).post("/api/bookings/1/cancel");
    expect(res.status).toBe(401);
  });

  it("cancels own booking, returns 200 with status cancelled, and returns seats for another user to book", async () => {
    const alice = await signup("alice@example.com");
    const bob = await signup("bob@example.com");
    const event = await insertEvent({ seatsAvailable: 3, priceCents: 2000 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);
    await expect(seatsOf(event.id)).resolves.toBe(0);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set(bearer(alice.token));

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body).toMatchObject({
      id: bookRes.body.id,
      userId: alice.user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceCents: 6000,
      status: "cancelled",
    });
    await expect(seatsOf(event.id)).resolves.toBe(3);

    const bobBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(bob.token))
      .send({ tickets: 2 });
    expect(bobBook.status).toBe(201);
    await expect(seatsOf(event.id)).resolves.toBe(1);
  });

  it('returns 409 "This booking is already cancelled" on second cancel without returning seats twice', async () => {
    const alice = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 5 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    await expect(seatsOf(event.id)).resolves.toBe(3);

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set(bearer(alice.token));
    expect(firstCancel.status).toBe(200);
    await expect(seatsOf(event.id)).resolves.toBe(5);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set(bearer(alice.token));
    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body).toEqual({
      error: "This booking is already cancelled",
    });
    await expect(seatsOf(event.id)).resolves.toBe(5);
  });

  it('returns 403 "You can only cancel your own bookings" when another user tries to cancel', async () => {
    const alice = await signup("alice@example.com");
    const bob = await signup("bob@example.com");
    const event = await insertEvent({ seatsAvailable: 5 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    const res = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set(bearer(bob.token));

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: "You can only cancel your own bookings",
    });
    await expect(seatsOf(event.id)).resolves.toBe(3);
  });

  it("returns 400 when trying to cancel after the event has already started", async () => {
    const alice = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 5 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(alice.token))
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    // Move event into the past directly in DB to simulate time passing after booking.
    await db
      .update(events)
      .set({ startsAt: new Date(Date.now() - 60_000) })
      .where(eq(events.id, event.id));

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set(bearer(alice.token));

    expect(cancelRes.status).toBe(400);
    expect(cancelRes.body.error).toMatch(/already started/i);
    await expect(seatsOf(event.id)).resolves.toBe(3);
  });

  it("returns 404 for unknown booking and 400 for invalid booking id", async () => {
    const alice = await signup("alice@example.com");

    const missing = await request(app)
      .post("/api/bookings/999999/cancel")
      .set(bearer(alice.token));
    expect(missing.status).toBe(404);

    const badId = await request(app)
      .post("/api/bookings/abc/cancel")
      .set(bearer(alice.token));
    expect(badId.status).toBe(400);
  });
});
