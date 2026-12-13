import { and, eq, gt, gte, sql } from "drizzle-orm";
import { db } from "../db";
import { bookings, events } from "../db/schema";
import { badRequest, conflict, notFound } from "../errors";

export async function bookTickets(
  userId: number,
  eventId: number,
  tickets: number
) {
  return db.transaction(
    async (tx) => {
      const now = new Date();
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, eventId));

      if (!event) {
        throw notFound("Event not found");
      }

      if (event.startsAt.getTime() <= now.getTime()) {
        throw badRequest(
          "This event has already started and cannot be booked"
        );
      }

      if (tickets > event.seatsAvailable) {
        throw conflict(
          `Only ${event.seatsAvailable} seat(s) left for this event`
        );
      }

      // Conditional update guarantees no overselling even under concurrent requests.
      const updated = await tx
        .update(events)
        .set({
          seatsAvailable: sql`${events.seatsAvailable} - ${tickets}`,
        })
        .where(
          and(
            eq(events.id, eventId),
            gte(events.seatsAvailable, tickets),
            gt(events.startsAt, now)
          )
        )
        .returning({ priceCents: events.priceCents });

      if (updated.length === 0) {
        const [latest] = await tx
          .select({ seatsAvailable: events.seatsAvailable })
          .from(events)
          .where(eq(events.id, eventId));
        const remaining = latest?.seatsAvailable ?? 0;
        throw conflict(`Only ${remaining} seat(s) left for this event`);
      }

      const [booking] = await tx
        .insert(bookings)
        .values({
          userId,
          eventId,
          tickets,
          totalPriceCents: updated[0].priceCents * tickets,
          bookedAt: now,
        })
        .returning();

      return booking;
    },
    { behavior: "immediate" }
  );
}
