import { and, desc, eq, gt, gte, sql } from "drizzle-orm";
import { db } from "../db";
import { bookings, events } from "../db/schema";
import { badRequest, conflict, forbidden, notFound } from "../errors";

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

export async function listBookingsForUser(userId: number) {
  const rows = await db
    .select({
      id: bookings.id,
      userId: bookings.userId,
      eventId: bookings.eventId,
      tickets: bookings.tickets,
      totalPriceCents: bookings.totalPriceCents,
      bookedAt: bookings.bookedAt,
      status: bookings.status,
      event: {
        id: events.id,
        code: events.code,
        name: events.name,
        venue: events.venue,
        category: events.category,
        startsAt: events.startsAt,
      },
    })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.userId, userId))
    .orderBy(desc(bookings.bookedAt), desc(bookings.id));

  const nowMs = Date.now();
  return rows.map((row) => ({
    ...row,
    canCancel:
      row.status === "confirmed" && row.event.startsAt.getTime() > nowMs,
  }));
}

export async function cancelBooking(userId: number, bookingId: number) {
  return db.transaction(
    async (tx) => {
      const now = new Date();
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId));

      if (!booking) {
        throw notFound("Booking not found");
      }

      if (booking.userId !== userId) {
        throw forbidden("You can only cancel your own bookings");
      }

      if (booking.status === "cancelled") {
        throw conflict("This booking is already cancelled");
      }

      const [event] = await tx
        .select({ startsAt: events.startsAt })
        .from(events)
        .where(eq(events.id, booking.eventId));

      if (!event) {
        throw notFound("Event not found");
      }

      if (event.startsAt.getTime() <= now.getTime()) {
        throw badRequest(
          "This event has already started and the booking cannot be cancelled"
        );
      }

      // Guard status transition so concurrent cancel requests cannot refund seats twice.
      const updated = await tx
        .update(bookings)
        .set({ status: "cancelled" })
        .where(and(eq(bookings.id, bookingId), eq(bookings.status, "confirmed")))
        .returning();

      if (updated.length === 0) {
        throw conflict("This booking is already cancelled");
      }

      await tx
        .update(events)
        .set({
          seatsAvailable: sql`${events.seatsAvailable} + ${booking.tickets}`,
        })
        .where(eq(events.id, booking.eventId));

      return updated[0];
    },
    { behavior: "immediate" }
  );
}
