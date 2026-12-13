import { and, asc, eq, gt, ne } from "drizzle-orm";
import { db } from "../db";
import { bookings, events } from "../db/schema";
import { conflict, isUniqueConstraintError, notFound } from "../errors";
import type { CreateEventInput, UpdateEventInput } from "../validation";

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

export async function listUpcomingEvents() {
  const now = new Date();
  return db
    .select()
    .from(events)
    .where(gt(events.startsAt, now))
    .orderBy(asc(events.startsAt));
}

export async function updateEvent(id: number, input: UpdateEventInput) {
  const [existing] = await db
    .select()
    .from(events)
    .where(eq(events.id, id));

  if (!existing) {
    throw notFound("Event not found");
  }

  if (input.code !== undefined && input.code !== existing.code) {
    const [collision] = await db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.code, input.code), ne(events.id, id)));

    if (collision) {
      throw conflict(`An event with code "${input.code}" already exists`);
    }
  }

  try {
    const [updated] = await db
      .update(events)
      .set(input)
      .where(eq(events.id, id))
      .returning();

    return updated;
  } catch (err) {
    if (isUniqueConstraintError(err) && input.code !== undefined) {
      throw conflict(`An event with code "${input.code}" already exists`);
    }
    throw err;
  }
}

export async function deleteEvent(id: number): Promise<void> {
  await db.transaction(async (tx) => {
    // Delete dependent bookings before deleting the event in one atomic transaction.
    await tx.delete(bookings).where(eq(bookings.eventId, id));

    const deleted = await tx
      .delete(events)
      .where(eq(events.id, id))
      .returning({ id: events.id });

    if (deleted.length === 0) {
      throw notFound("Event not found");
    }
  });
}
