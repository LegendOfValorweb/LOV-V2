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
    return false;
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });

  return true;
}
