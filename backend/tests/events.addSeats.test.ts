import request from "supertest";
import app from "../src/app";
import {
  bearer,
  insertEvent,
  resetDb,
  seatsOf,
  signup,
  signupAdmin,
} from "./helpers";

describe("POST /api/events/:id/add-seats", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("allows an admin to add seats and returns 200 with updated seatsAvailable", async () => {
    const admin = await signupAdmin();
    const event = await insertEvent({ seatsAvailable: 5 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: event.id,
      seatsAvailable: 55,
    });
    await expect(seatsOf(event.id)).resolves.toBe(55);
  });

  it.each([
    { label: "0", body: { seats: 0 } },
    { label: "-3", body: { seats: -3 } },
    { label: "1.5", body: { seats: 1.5 } },
    { label: '"5"', body: { seats: "5" } },
    { label: "undefined", body: {} },
  ])(
    'returns 400 "seats must be a whole number of at least 1" for $label',
    async ({ body }) => {
      const admin = await signupAdmin();
      const event = await insertEvent({ seatsAvailable: 5 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(admin.token))
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: "seats must be a whole number of at least 1",
      });
      await expect(seatsOf(event.id)).resolves.toBe(5);
    }
  );

  it("returns 404 for unknown event, 400 for invalid id, 403 for non-admin, and 401 without token", async () => {
    const admin = await signupAdmin();
    const user = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 5 });

    const missing = await request(app)
      .post("/api/events/999999/add-seats")
      .set(bearer(admin.token))
      .send({ seats: 10 });
    expect(missing.status).toBe(404);

    const badId = await request(app)
      .post("/api/events/abc/add-seats")
      .set(bearer(admin.token))
      .send({ seats: 10 });
    expect(badId.status).toBe(400);

    const forbiddenRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(bearer(user.token))
      .send({ seats: 10 });
    expect(forbiddenRes.status).toBe(403);

    const unauthRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .send({ seats: 10 });
    expect(unauthRes.status).toBe(401);
  });

  it("allows a previously sold-out event to be booked again after adding seats", async () => {
    const admin = await signupAdmin();
    const user = await signup("alice@example.com");
    const event = await insertEvent({ seatsAvailable: 0 });

    const soldOut = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });
    expect(soldOut.status).toBe(409);

    const added = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 4 });
    expect(added.status).toBe(200);

    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 2 });
    expect(booked.status).toBe(201);
    await expect(seatsOf(event.id)).resolves.toBe(2);
  });
});
