import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth";
import * as eventService from "../services/eventService";
import { createEventSchema, parseBody } from "../validation";

export const eventsRouter = Router();

eventsRouter.post("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const input = parseBody(createEventSchema, req.body);
    const created = await eventService.createEvent(input);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});
