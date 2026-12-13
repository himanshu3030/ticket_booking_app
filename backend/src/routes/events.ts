import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth";
import * as eventService from "../services/eventService";
import {
  createEventSchema,
  parseBody,
  parseId,
  requireWholeNumber,
  searchEventsQuerySchema,
  updateEventSchema,
} from "../validation";

export const eventsRouter = Router();

eventsRouter.get("/", authenticate, async (_req, res, next) => {
  try {
    const list = await eventService.listUpcomingEvents();
    res.status(200).json(list);
  } catch (err) {
    next(err);
  }
});

// Declared before any /:id route so "/search" is never matched as an event id.
eventsRouter.get("/search", authenticate, async (req, res, next) => {
  try {
    const filters = parseBody(searchEventsQuerySchema, req.query);
    const results = await eventService.searchEvents(filters);
    res.status(200).json(results);
  } catch (err) {
    next(err);
  }
});

eventsRouter.post("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const input = parseBody(createEventSchema, req.body);
    const created = await eventService.createEvent(input);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

eventsRouter.put("/:id", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const input = parseBody(updateEventSchema, req.body);
    const updated = await eventService.updateEvent(id, input);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
});

eventsRouter.delete(
  "/:id",
  authenticate,
  requireAdmin,
  async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      await eventService.deleteEvent(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

eventsRouter.post(
  "/:id/add-seats",
  authenticate,
  requireAdmin,
  async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      const seats = requireWholeNumber(req.body, "seats");
      const updated = await eventService.addSeats(id, seats);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }
);
