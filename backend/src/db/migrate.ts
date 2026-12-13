import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { config } from "../config";

/**
 * Applies Drizzle SQL migrations using a path resolved from process.cwd()
 * so both ts-node (src/) and compiled JS (dist/) locate ./drizzle.
 */
export async function runMigrations(): Promise<void> {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  const migrationClient = createClient({ 
    url: config.databaseUrl,
    authToken: config.databaseAuthToken,
  });
  const migrationDb = drizzle(migrationClient);

  try {
    await migrate(migrationDb, { migrationsFolder });
  } finally {
    migrationClient.close();
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log("Migrations applied successfully");
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
