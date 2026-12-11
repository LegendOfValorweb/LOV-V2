import express, { type Express } from "express";
import fs from "fs";
import path from "path";

/**
 * Serves the built SPA from dist/public.
 * Returns false when the frontend was not built, so API-only deployments
 * keep working without requiring a client build.
 */
export function serveStatic(app: Express): boolean {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.warn(
      `[static] frontend build not found at ${distPath} — the server is running as an API-only service. ` +
        `Run "npm run build" (backend + SPA) to serve the game from "/".`,
    );
    return false;
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });

  return true;
}
