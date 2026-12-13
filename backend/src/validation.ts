import { z } from "zod";
import { badRequest } from "./errors";

/**
 * Validates unknown input against a Zod schema and throws a 400 AppError
 * with a concise, human-readable message on failure.
 */
export function parseBody<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
    throw badRequest(`${field}${first.message}`);
  }
  return result.data;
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
