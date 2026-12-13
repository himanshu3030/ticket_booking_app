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
