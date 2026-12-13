import { eq } from "drizzle-orm";
import { db } from "../db";
import { events } from "../db/schema";
import { conflict, isUniqueConstraintError } from "../errors";
import type { CreateEventInput } from "../validation";

export async function createEvent(input: CreateEventInput) {
  const [existing] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.code, input.code));

  if (existing) {
    throw conflict(`An event with code "${input.code}" already exists`);
  }

  try {
    const [created] = await db.insert(events).values(input).returning();
    return created;
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw conflict(`An event with code "${input.code}" already exists`);
    }
    throw err;
  }
}
