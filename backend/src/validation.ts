import { z } from "zod";
import { EVENT_CATEGORIES } from "./db/schema";
import { badRequest } from "./errors";

/**
 * Validates unknown input against a Zod schema and throws a 400 AppError
 * with a concise, human-readable message on failure.
 */
export function parseBody<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown
): z.output<S> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
    throw badRequest(`${field}${first.message}`);
  }
  return result.data;
}

/**
 * Parses a route :id parameter and ensures it is a positive integer.
 */
export function parseId(raw: unknown): number {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    throw badRequest("Invalid id: must be a positive integer");
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw badRequest("Invalid id: must be a positive integer");
  }
  return id;
}

/**
 * Validates that an integer field in req.body is a strict JSON number >= 1
 * (rejecting strings, floats, booleans, null, and missing values).
 */
export function requireWholeNumber(body: unknown, field: string): number {
  const value =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)[field]
      : undefined;

  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw badRequest(`${field} must be a whole number of at least 1`);
  }

  return value;
}

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const dateSchema = z
  .union([z.string().trim().min(1, "Invalid date"), z.date()])
  .transform((val, ctx) => {
    const date = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(date.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid date",
      });
      return z.NEVER;
    }
    return date;
  });

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .max(30, "Event code must be at most 30 characters"),
  name: z
    .string()
    .trim()
    .min(1, "Event name is required")
    .max(120, "Event name must be at most 120 characters"),
  venue: z
    .string()
    .trim()
    .min(1, "Venue is required")
    .max(120, "Venue must be at most 120 characters"),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: dateSchema,
  priceCents: z
    .number()
    .int("priceCents must be an integer")
    .min(0, "priceCents must be at least 0"),
  seatsAvailable: z
    .number()
    .int("seatsAvailable must be an integer")
    .min(0, "seatsAvailable must be at least 0"),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

const optionalNonNegativeIntQuery = z
  .string()
  .trim()
  .transform((val, ctx) => {
    if (!/^\d+$/.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Must be a non-negative integer",
      });
      return z.NEVER;
    }
    const num = Number(val);
    if (!Number.isSafeInteger(num)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Must be a valid integer",
      });
      return z.NEVER;
    }
    return num;
  })
  .optional();

export const searchEventsQuerySchema = z.object({
  name: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  venue: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  category: z.enum(EVENT_CATEGORIES).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  minPriceCents: optionalNonNegativeIntQuery,
  maxPriceCents: optionalNonNegativeIntQuery,
});

export type SearchEventsFilters = z.output<typeof searchEventsQuerySchema>;
