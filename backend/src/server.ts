import app from "./app";
import { config } from "./config";

function startServer(): void {
  app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });
}

startServer();
