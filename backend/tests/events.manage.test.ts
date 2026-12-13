import { eq } from "drizzle-orm";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { bookings, events } from "../src/db/schema";
import {
  bearer,
  insertEvent,
  resetDb,
  signup,
  signupAdmin,
} from "./helpers";

describe("GET /api/events, PUT /api/events/:id, DELETE /api/events/:id", () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe("GET /api/events", () => {
    it("requires authentication (401 without token)", async () => {
      const res = await request(app).get("/api/events");
      expect(res.status).toBe(401);
    });

    it("returns only upcoming events (startsAt > now), sorted soonest first", async () => {
      const user = await signup("alice@example.com");
      const now = Date.now();

      await insertEvent({
        code: "PAST-1",
        startsAt: new Date(now - 3_600_000),
      });
      const later = await insertEvent({
        code: "LATER-1",
        startsAt: new Date(now + 5 * 86_400_000),
      });
      const sooner = await insertEvent({
        code: "SOONER-1",
        startsAt: new Date(now + 2 * 86_400_000),
      });

      const res = await request(app)
        .get("/api/events")
        .set(bearer(user.token));

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.map((e: { id: number }) => e.id)).toEqual([
        sooner.id,
        later.id,
      ]);
    });
  });

  describe("PUT /api/events/:id", () => {
    it("updates fields for an admin and returns 200", async () => {
      const admin = await signupAdmin();
      const event = await insertEvent({
        code: "UPD-1",
        name: "Original Name",
        priceCents: 1000,
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin.token))
        .send({ name: "Updated Name", priceCents: 2000 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: event.id,
        code: "UPD-1",
        name: "Updated Name",
        priceCents: 2000,
      });
    });

    it("allows an event to keep its own code", async () => {
      const admin = await signupAdmin();
      const event = await insertEvent({ code: "KEEP-1", venue: "Old Venue" });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin.token))
        .send({ code: "KEEP-1", venue: "New Venue" });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe("KEEP-1");
      expect(res.body.venue).toBe("New Venue");
    });

    it("returns 409 when changing code to another event's code", async () => {
      const admin = await signupAdmin();
      await insertEvent({ code: "TAKEN-1" });
      const target = await insertEvent({ code: "FREE-2" });

      const res = await request(app)
        .put(`/api/events/${target.id}`)
        .set(bearer(admin.token))
        .send({ code: "TAKEN-1" });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: 'An event with code "TAKEN-1" already exists',
      });
    });

    it("returns 404 for unknown id, 400 for empty body or invalid id, and 403 for non-admin", async () => {
      const admin = await signupAdmin();
      const user = await signup("bob@example.com");
      const event = await insertEvent();

      const missingRes = await request(app)
        .put("/api/events/999999")
        .set(bearer(admin.token))
        .send({ name: "Nope" });
      expect(missingRes.status).toBe(404);

      const emptyRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set(bearer(admin.token))
        .send({});
      expect(emptyRes.status).toBe(400);
      expect(emptyRes.body).toEqual({ error: expect.any(String) });

      const badIdRes = await request(app)
        .put("/api/events/abc")
        .set(bearer(admin.token))
        .send({ name: "Bad ID" });
      expect(badIdRes.status).toBe(400);

      const forbiddenRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set(bearer(user.token))
        .send({ name: "Forbidden" });
      expect(forbiddenRes.status).toBe(403);
    });
  });

  describe("DELETE /api/events/:id", () => {
    it("deletes the event and its bookings in one transaction and returns 204", async () => {
      const admin = await signupAdmin();
      const user = await signup("charlie@example.com");
      const event = await insertEvent({ priceCents: 1500, seatsAvailable: 10 });

      await db.insert(bookings).values({
        userId: user.user.id,
        eventId: event.id,
        tickets: 2,
        totalPriceCents: 3000,
        bookedAt: new Date(),
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(bearer(admin.token));

      expect(res.status).toBe(204);
      expect(res.text).toBe("");

      const remainingEvents = await db
        .select()
        .from(events)
        .where(eq(events.id, event.id));
      const remainingBookings = await db
        .select()
        .from(bookings)
        .where(eq(bookings.eventId, event.id));

      expect(remainingEvents).toHaveLength(0);
      expect(remainingBookings).toHaveLength(0);
    });

    it("returns 404 for unknown id, 400 for invalid id, and 403 for non-admin", async () => {
      const admin = await signupAdmin();
      const user = await signup("dana@example.com");
      const event = await insertEvent();

      const missingRes = await request(app)
        .delete("/api/events/999999")
        .set(bearer(admin.token));
      expect(missingRes.status).toBe(404);

      const badIdRes = await request(app)
        .delete("/api/events/abc")
        .set(bearer(admin.token));
      expect(badIdRes.status).toBe(400);

      const forbiddenRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(bearer(user.token));
      expect(forbiddenRes.status).toBe(403);
    });
  });
});
