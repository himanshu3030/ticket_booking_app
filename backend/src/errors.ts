/**
 * Operational HTTP error carrying a status code so errorHandler can return consistent JSON errors.
 */
export class AppError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export function badRequest(message: string): AppError {
  return new AppError(400, message);
}

export function unauthorized(message: string): AppError {
  return new AppError(401, message);
}

export function forbidden(message: string): AppError {
  return new AppError(403, message);
}

export function notFound(message: string): AppError {
  return new AppError(404, message);
}

export function conflict(message: string): AppError {
  return new AppError(409, message);
}

export function isUniqueConstraintError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false;
  }
  return (
    err.message.includes("UNIQUE constraint failed") ||
    err.message.includes("SQLITE_CONSTRAINT")
  );
}
