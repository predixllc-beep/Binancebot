import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve frontend build in production / server layouts
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const potentialDistPaths = [
  path.resolve(__dirname, "../../nexus-trade-os/dist"),
  path.resolve(__dirname, "../../../artifacts/nexus-trade-os/dist"),
  path.resolve(__dirname, "../artifacts/nexus-trade-os/dist"),
  path.resolve("/app/artifacts/nexus-trade-os/dist"),
];

let activeDist: string | null = null;
for (const p of potentialDistPaths) {
  if (fs.existsSync(p)) {
    activeDist = p;
    break;
  }
}

if (activeDist) {
  logger.info(`Static frontend dist found and serving from: ${activeDist}`);
  app.use(express.static(activeDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/ws")) {
      return next();
    }
    res.sendFile(path.join(activeDist!, "index.html"), (err) => {
      if (err) next();
    });
  });
} else {
  logger.warn("Static frontend dist folder not found — API mode only");
}

export default app;
