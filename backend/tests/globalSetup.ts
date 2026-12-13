import fs from "node:fs";
import path from "node:path";
import "./env";
import { runMigrations } from "../src/db/migrate";

export default async function globalSetup(): Promise<void> {
  // Remove any leftover SQLite test database files so each run starts from a clean migration.
  const baseDbPath = path.resolve(process.cwd(), "test.db");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    fs.rmSync(`${baseDbPath}${suffix}`, { force: true });
  }

  await runMigrations();
}
