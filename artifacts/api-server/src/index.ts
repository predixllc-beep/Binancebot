import { createServer } from "http";
import app from "./app.js";
import { logger } from "./lib/logger.js";
import { initWsHub } from "./lib/ws-hub.js";
import { seedDefaults } from "./lib/seed.js";
import { vault } from "./lib/vault.js";
import { syncStrategiesFromDb } from "./routes/strategies.js";

const rawPort = process.env["PORT"];
if (!rawPort) throw new Error("PORT environment variable is required but was not provided.");

let port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT value: "${rawPort}"`);

if (process.env.NODE_ENV !== "production" && port === 3000) {
  // In local development, Vite occupies Port 3000 and proxies to 8081.
  // We force API Server to 8081 to avoid port conflicts.
  port = 8081;
}

const server = createServer(app);
initWsHub(server);

server.listen(port, "0.0.0.0", () => {
  logger.info({ port }, "Nexus API Server + WS Hub listening");
  // DB hazır olduğunda varsayılan verileri seed et ve sonra vault/strategies sync et
  seedDefaults()
    .then(async () => {
      await vault.syncFromDb();
      await syncStrategiesFromDb();
    })
    .catch((e) => logger.warn({ err: e }, "seedDefaults or cache sync failed"));
});
