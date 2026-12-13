import { db } from "../src/db";
import { bookings, events, users } from "../src/db/schema";

/**
 * Clears all rows in child-before-parent order so every test begins with an empty database.
 */
export async function resetDb(): Promise<void> {
  await db.delete(bookings);
  await db.delete(events);
  await db.delete(users);
}
