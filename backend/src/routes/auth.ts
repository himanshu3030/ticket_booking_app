import { Router } from "express";
import * as authService from "../services/authService";
import { credentialsSchema, parseBody } from "../validation";

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const { email, password } = parseBody(credentialsSchema, req.body);
    const result = await authService.register(email, password);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});
