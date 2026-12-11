// Fails the production build when the SPA bundle is missing.
// Without this guard a backend-only build deploys silently: "/" 404s while
// /api/health still answers {"status":"ok"}.
import fs from "fs";
import path from "path";

const required = ["dist/index.cjs", "dist/public/index.html"];
const missing = required.filter((file) => !fs.existsSync(path.resolve(process.cwd(), file)));

if (missing.length > 0) {
  console.error(`[build] missing build output: ${missing.join(", ")}`);
  console.error("[build] expected the API bundle and the SPA (dist/public/index.html).");
  process.exit(1);
}

console.log(`[build] ok: ${required.join(", ")}`);
