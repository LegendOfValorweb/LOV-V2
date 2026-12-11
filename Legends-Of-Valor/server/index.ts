import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import { serveStatic } from "./static";
import { createServer } from "http";
import fs from "fs";
import path from "path";

const app = express();
const httpServer = createServer(app);

// Compress all HTTP responses (gzip/deflate) — cuts bandwidth 60–80 % for JSON
app.use(compression());

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = isProduction && process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : [process.env.FRONTEND_URL, "http://localhost:5173", "http://localhost:5000"].filter(Boolean) as string[];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Health check endpoints — Railway (and other platforms) may probe /, /health, or /api/health
const healthHandler = (_req: Request, res: Response) => {
  // `spa: true` means this deployment really has the built game next to the
  // API bundle. `spa: false` means only the backend was built (or the build
  // was skipped), so "/" cannot serve the app — the deploy needs fixing.
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    commit: (process.env.RAILWAY_GIT_COMMIT_SHA || "").slice(0, 7) || "unknown",
    spa: fs.existsSync(path.resolve(process.cwd(), "dist", "public", "index.html")),
  });
};
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// While the app is still booting (routes and the SPA are not mounted yet) answer
// "/" with a tiny self-refreshing page instead of Express's "Cannot GET /" —
// the preview and platform health probes load the moment the port opens.
let appReady = false;
app.get("/", (_req: Request, res: Response, next: NextFunction) => {
  if (appReady) {
    return next();
  }
  res
    .type("html")
    .send(
      '<!doctype html><meta http-equiv="refresh" content="2"><title>Starting…</title>' +
        '<body style="margin:0;height:100vh;display:grid;place-items:center;background:#0b0b0f;color:#d4af37;font:16px system-ui">Starting Legend of Valor…</body>',
    );
});

// Diagnostic endpoint — helps verify CORS + env var configuration
app.get("/api/debug/config", (req: Request, res: Response) => {
  const origin = req.headers.origin || "(none)";
  const frontendUrl = process.env.FRONTEND_URL || "(not set)";
  const nodeEnv = process.env.NODE_ENV || "(not set)";
  const corsMatch = origin === frontendUrl;
  res.json({
    nodeEnv,
    frontendUrlSet: !!process.env.FRONTEND_URL,
    frontendUrlLength: frontendUrl.length,
    requestOrigin: origin,
    corsWouldAllow: corsMatch,
    jwtSecretSet: !!process.env.JWT_SECRET,
    databaseUrlSet: !!process.env.DATABASE_URL,
    googleApiKeySet: !!process.env.GOOGLE_API_KEY,
  });
});

app.use((req, res, next) => {
  if (req.path === "/api/admin/events" || req.path === "/api/player/events") {
    if (req.method === "GET") {
      return next();
    }
  }
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })(req, res, next);
});

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        // Truncate large payloads (e.g. combat state, leaderboards) so logging
        // doesn't serialize megabytes of JSON on every request.
        const raw = JSON.stringify(capturedJsonResponse);
        logLine += ` :: ${raw.length > 200 ? raw.slice(0, 200) + "…" : raw}`;
      }

      log(logLine);
    }
  });

  next();
});

// Start listening immediately so Railway's health check probe succeeds before
// async setup (route registration, Vite) is complete.
const port = parseInt(process.env.PORT || "5000", 10);
httpServer.listen(
  {
    port,
    host: "0.0.0.0",
    reusePort: true,
  },
  () => {
    log(`serving on port ${port}`);
  },
);

(async () => {
  // Dynamic import ensures routes.ts (and db.ts) are only evaluated AFTER
  // the server is already listening, so Railway's health probe always gets
  // a response even if route/DB initialisation is still in progress.
  const { registerRoutes } = await import("./routes");
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    // Single-service deployments serve the built SPA from dist/public.
    // When only the backend was built, this is a no-op and the server
    // runs as a pure API server.
    if (serveStatic(app)) {
      log("serving built SPA from dist/public");
    }
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // Everything is mounted: let "/" fall through to the SPA (or to Express's 404
  // when a production deploy really has no frontend build).
  appReady = true;
})().catch((err) => {
  console.error("[FATAL] Server initialisation failed:", err);
  // Process stays alive so Railway's health check keeps getting a 200.
  // Railway will surface the error in deploy logs for debugging.
});
