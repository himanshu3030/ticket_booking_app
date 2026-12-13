import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { USER_ROLES, type UserRole } from "../db/schema";
import { forbidden, unauthorized } from "../errors";

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}

function isValidRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}

/**
 * Verifies the Bearer JWT and attaches { id, role } onto res.locals.user.
 * Applied per route so unknown endpoints still reach the JSON 404 handler.
 */
export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    next(unauthorized("Authentication required"));
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    next(unauthorized("Authentication required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (typeof decoded !== "object" || decoded === null) {
      next(unauthorized("Invalid or expired token"));
      return;
    }

    const payload = decoded as { sub?: unknown; role?: unknown };
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0 || !isValidRole(payload.role)) {
      next(unauthorized("Invalid or expired token"));
      return;
    }

    res.locals.user = {
      id: userId,
      role: payload.role,
    } satisfies AuthenticatedUser;
    next();
  } catch {
    next(unauthorized("Invalid or expired token"));
  }
}

export function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  const user = res.locals.user as AuthenticatedUser | undefined;
  if (!user || user.role !== "ADMIN") {
    next(forbidden("Admin access required"));
    return;
  }
  next();
}
