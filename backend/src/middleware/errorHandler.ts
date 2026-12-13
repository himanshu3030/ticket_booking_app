import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors";

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
}

function isMalformedJsonError(err: unknown): err is JsonSyntaxError {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const syntaxErr = err as JsonSyntaxError;
  return syntaxErr.type === "entity.parse.failed" || syntaxErr.status === 400;
}

/**
 * Centralized Express error handler ensuring every error response follows { error: string }.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (isMalformedJsonError(err)) {
    res.status(400).json({ error: "Invalid JSON payload" });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
