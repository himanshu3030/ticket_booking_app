import { Router } from "express";
import { authenticate, type AuthenticatedUser } from "../middleware/auth";
import * as bookingService from "../services/bookingService";
import { parseId, requireWholeNumber } from "../validation";

export const bookingsRouter = Router();

bookingsRouter.post(
  "/events/:id/book",
  authenticate,
  async (req, res, next) => {
    try {
      const eventId = parseId(req.params.id);
      const tickets = requireWholeNumber(req.body, "tickets");
      const user = res.locals.user as AuthenticatedUser;

      const booking = await bookingService.bookTickets(
        user.id,
        eventId,
        tickets
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  }
);

bookingsRouter.get("/bookings/me", authenticate, async (_req, res, next) => {
  try {
    const user = res.locals.user as AuthenticatedUser;
    const list = await bookingService.listBookingsForUser(user.id);
    res.status(200).json(list);
  } catch (err) {
    next(err);
  }
});

bookingsRouter.post(
  "/bookings/:id/cancel",
  authenticate,
  async (req, res, next) => {
    try {
      const bookingId = parseId(req.params.id);
      const user = res.locals.user as AuthenticatedUser;
      const cancelled = await bookingService.cancelBooking(user.id, bookingId);
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  }
);
