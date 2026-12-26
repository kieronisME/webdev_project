import { pinoHttp } from "pino-http";
import { logger } from "./logger.js";

import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import config from "./config.js";
import { pool } from "./db.js";
import authRoutes from "./routes/auth.routes.js";
import storageRoutes from "./routes/storage.routes.js";
import filesRoutes from "./routes/files.routes.js";
import {
  unknownEndpoint,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 0);
// Disable strict CSP so React can load scripts
app.use(helmet({ contentSecurityPolicy: false }));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json());

app.get("/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/storage", storageRoutes);
app.use("/api/files", filesRoutes);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(__dirname, "../dist")));

app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    res.sendFile(path.join(__dirname, "../dist", "index.html"));
  } else {
    next();
  }
});

app.use(unknownEndpoint);
app.use(errorHandler);

export default app;
