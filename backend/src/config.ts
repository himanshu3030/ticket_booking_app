import dotenv from "dotenv";

// Load .env in local development without overriding variables already set by tests or the host.
dotenv.config();

function parsePort(raw: string | undefined): number {
  const value = raw ?? "3000";
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT: ${value}`);
  }
  return parsed;
}

function resolveJwtSecret(nodeEnv: string, raw: string | undefined): string {
  if (raw && raw.trim().length > 0) {
    return raw;
  }
  if (nodeEnv === "production") {
    throw new Error("JWT_SECRET must be set when NODE_ENV=production");
  }
  return "dev-only-jwt-secret";
}

function parseAdminEmails(raw: string | undefined): string[] {
  const value = raw ?? "admin@example.com";
  return value
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0);
}

const nodeEnv = process.env.NODE_ENV ?? "development";

export const config = {
  nodeEnv,
  port: parsePort(process.env.PORT),
  databaseUrl: process.env.DATABASE_URL ?? "file:./dev.db",
  databaseAuthToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined,
  jwtSecret: resolveJwtSecret(nodeEnv, process.env.JWT_SECRET),
  adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS),
};
