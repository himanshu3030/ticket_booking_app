import bcrypt from "bcryptjs";
import { client, db } from "./index";
import { runMigrations } from "./migrate";
import { events, users } from "./schema";

const BCRYPT_ROUNDS = 10;

async function seed(): Promise<void> {
  await runMigrations();

  const adminPasswordHash = await bcrypt.hash("admin12345", BCRYPT_ROUNDS);
  const userPasswordHash = await bcrypt.hash("user12345", BCRYPT_ROUNDS);

  await db
    .insert(users)
    .values([
      {
        email: "admin@example.com",
        passwordHash: adminPasswordHash,
        role: "ADMIN",
      },
      {
        email: "user@example.com",
        passwordHash: userPasswordHash,
        role: "USER",
      },
    ])
    .onConflictDoNothing({ target: users.email });

  const now = Date.now();
  const day = 86_400_000;

  await db
    .insert(events)
    .values([
      {
        code: "CONC-2026-01",
        name: "Neon Nights Live",
        venue: "Skyline Amphitheatre",
        category: "concert",
        startsAt: new Date(now + 3 * day),
        priceCents: 4500,
        seatsAvailable: 120,
      },
      {
        code: "CONF-2026-01",
        name: "Full-Stack Architecture Summit",
        venue: "Metro Convention Center",
        category: "conference",
        startsAt: new Date(now + 7 * day),
        priceCents: 12000,
        seatsAvailable: 80,
      },
      {
        code: "SPRT-2026-01",
        name: "City Cup Finals",
        venue: "National Stadium",
        category: "sports",
        startsAt: new Date(now + 10 * day),
        priceCents: 6000,
        seatsAvailable: 3,
      },
      {
        code: "THTR-2026-01",
        name: "Midnight in Venice",
        venue: "Royal Playhouse",
        category: "theatre",
        startsAt: new Date(now + 14 * day),
        priceCents: 3500,
        seatsAvailable: 40,
      },
      {
        code: "CONF-2026-02",
        name: "Open Source Community Day",
        venue: "Civic Innovation Hub",
        category: "conference",
        startsAt: new Date(now + 21 * day),
        priceCents: 0,
        seatsAvailable: 150,
      },
      {
        code: "CONC-2026-02",
        name: "Acoustic Sunset Sessions",
        venue: "Harbor Pavilion",
        category: "concert",
        startsAt: new Date(now + 28 * day),
        priceCents: 2500,
        seatsAvailable: 60,
      },
    ])
    .onConflictDoNothing({ target: events.code });
}

seed()
  .then(() => {
    console.log("Seed completed successfully");
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    client.close();
  });
