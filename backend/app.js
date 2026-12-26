import { logger } from "./src/logger.js";
import { pinoHttp } from "pino-http";

import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import config from "./src/config.js";
import { pool } from "./src/db.js";
import authRoutes from "./routes/auth.routes.js";
import storageRoutes from "./routes/storage.routes.js";
import filesRoutes from "./routes/files.routes.js";
import {
  unknownEndpoint,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();

// 1. Logging (must be the very first middleware)
app.use(
  pinoHttp({
    logger,
    customLogLevel: (req, res, err) => {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    customSuccessMessage: (req, res) =>
      `${req.method} ${req.url.split("?")[0]} ${res.statusCode}`,
    serializers: {
      req: (req) => ({ method: req.method, path: req.url.split("?")[0] }),
      res: (res) => ({ status_code: res.statusCode }),
    },
  }),
);

// 2. Standard middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json());

// 3. Health check
app.get("/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

// 4. Your Dropbox routes
app.use("/api/auth", authRoutes);
app.use("/api/storage", storageRoutes);
app.use("/api/files", filesRoutes);

// 5. Serve the frontend static files
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(__dirname, "../dist")));

// 6. SPA fallback (send index.html for any non-API route)
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    res.sendFile(path.join(__dirname, "../dist", "index.html"));
  } else {
    next();
  }
});

// 7. Error handling (must be at the very end)
app.use(unknownEndpoint);
app.use(errorHandler);

export default app;
