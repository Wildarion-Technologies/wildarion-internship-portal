import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { CONFIG } from "./config.js";
import { getDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import internRoutes from "./routes/intern.js";
import adminRoutes from "./routes/admin.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"]
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "256kb" }));

  // Allow GitHub Pages frontend to call Netlify backend with credentials
  const ALLOWED_ORIGINS = new Set([
    "https://sarveshmsm15.github.io",
    "http://localhost:5173",
    "http://localhost:4000"
  ]);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests. Please slow down and try again." }
  });

  app.use("/api", apiLimiter);

  app.get("/api/health", async (_req, res) => {
    await getDb();
    res.json({ ok: true, service: "wildarion-internship-portal" });
  });

  app.get("/api/public/domains", async (_req, res) => {
    try {
      const db = await getDb();
      res.json({
        domains: db.domains,
        schedule: {
          start: CONFIG.INTERNSHIP_START,
          end: CONFIG.INTERNSHIP_END,
          certUnlockDate: CONFIG.CERT_UNLOCK_DATE
        }
      });
    } catch {
      res.status(500).json({ error: "Unable to load domains." });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/intern", internRoutes);
  app.use("/api/admin", adminRoutes);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  if (fs.existsSync(CONFIG.DIST_DIR)) {
    app.use(express.static(CONFIG.DIST_DIR, { maxAge: "1h" }));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(CONFIG.DIST_DIR, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.json({
        ok: true,
        service: "Wildarion Internship Backend API",
        frontend: "https://sarveshmsm15.github.io/wildarion-internship-portal/"
      });
    });
  }

  // Global error handler — hides internal/sensitive error details
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request payload too large." });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON request." });
    }
    res.status(500).json({ error: "An unexpected server error occurred." });
  });

  return app;
}

const __filename = fileURLToPath(import.meta.url);

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const app = createApp();
  await getDb();
  app.listen(CONFIG.PORT, () => {
    process.stdout.write(`Wildarion server listening on http://localhost:${CONFIG.PORT}\n`);
  });
}
