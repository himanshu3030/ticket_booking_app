import app from "./app";
import { config } from "./config";
import { runMigrations } from "./db/migrate";

async function startServer(): Promise<void> {
  await runMigrations();

  app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
