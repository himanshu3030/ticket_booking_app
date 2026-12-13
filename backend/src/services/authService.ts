import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { db } from "../db";
import { users, type UserRole } from "../db/schema";
import { conflict, unauthorized } from "../errors";

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRES_IN = "7d";

export interface PublicUser {
  id: number;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function signToken(user: PublicUser): string {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function isUniqueConstraintError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false;
  }
  return (
    err.message.includes("UNIQUE constraint failed") ||
    err.message.includes("SQLITE_CONSTRAINT")
  );
}

export async function register(
  email: string,
  password: string
): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail));

  if (existing) {
    throw conflict("An account with this email already exists");
  }

  const role: UserRole = config.adminEmails.includes(normalizedEmail)
    ? "ADMIN"
    : "USER";
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const [created] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        passwordHash,
        role,
      })
      .returning({
        id: users.id,
        email: users.email,
        role: users.role,
      });

    return {
      user: created,
      token: signToken(created),
    };
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw conflict("An account with this email already exists");
    }
    throw err;
  }
}

export async function login(
  email: string,
  password: string
): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      role: users.role,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail));

  if (!user) {
    throw unauthorized("Invalid email or password");
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw unauthorized("Invalid email or password");
  }

  const publicUser: PublicUser = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  return {
    user: publicUser,
    token: signToken(publicUser),
  };
}
