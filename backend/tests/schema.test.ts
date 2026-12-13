import { db } from "../src/db";
import { bookings, events, users } from "../src/db/schema";
import { resetDb } from "./helpers";

describe("Database schema and test helpers", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("rejects inserting two events with the same code", async () => {
    const startsAt = new Date(Date.now() + 86_400_000);

    await db.insert(events).values({
      code: "CONF-2026",
      name: "Tech Conf",
      venue: "Main Hall",
      category: "conference",
      startsAt,
      priceCents: 2500,
      seatsAvailable: 100,
    });

    await expect(
      db.insert(events).values({
        code: "CONF-2026",
        name: "Another Conf",
        venue: "Side Hall",
        category: "conference",
        startsAt,
        priceCents: 3000,
        seatsAvailable: 50,
      })
    ).rejects.toThrow();
  });

  it("applies default values for user role (USER) and booking status (confirmed)", async () => {
    const [user] = await db
      .insert(users)
      .values({
        email: "alice@example.com",
        passwordHash: "hashed-password",
      })
      .returning();

    expect(user.role).toBe("USER");

    const [event] = await db
      .insert(events)
      .values({
        code: "SHOW-1",
        name: "Live Concert",
        venue: "Arena",
        category: "concert",
        startsAt: new Date(Date.now() + 86_400_000),
        priceCents: 5000,
        seatsAvailable: 20,
      })
      .returning();

    const [booking] = await db
      .insert(bookings)
      .values({
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPriceCents: 10000,
        bookedAt: new Date(),
      })
      .returning();

    expect(booking.status).toBe("confirmed");
  });

  it("resetDb empties users, events, and bookings tables", async () => {
    const [user] = await db
      .insert(users)
      .values({
        email: "bob@example.com",
        passwordHash: "hashed-password",
      })
      .returning();

    const [event] = await db
      .insert(events)
      .values({
        code: "GAME-1",
        name: "Championship",
        venue: "Stadium",
        category: "sports",
        startsAt: new Date(Date.now() + 86_400_000),
        priceCents: 4000,
        seatsAvailable: 10,
      })
      .returning();

    await db.insert(bookings).values({
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceCents: 4000,
      bookedAt: new Date(),
    });

    await resetDb();

    expect(await db.select().from(bookings)).toHaveLength(0);
    expect(await db.select().from(events)).toHaveLength(0);
    expect(await db.select().from(users)).toHaveLength(0);
  });
});
