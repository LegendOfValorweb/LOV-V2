# Deployment Guide

This project deploys as **one Node service**: the Express API and the built React SPA
are served from the same origin, so there is no separate frontend host, no API proxy
and no CORS split to configure.

Recommended host: **Railway** (a persistent Node server is required for the WebSockets
used by the live game). Any host that runs `npm run build` + `npm start` works the same way.

---

## 1. What the build produces

```bash
npm run build   # dist/index.cjs (API) + dist/public (SPA)
npm start       # serves both on $PORT
```

- `/` and every SPA route (`/base`, `/ai-chat`, …) return the built `index.html`.
- `/api/*` is handled by Express.
- `/health` and `/api/health` return `{ "status": "ok" }` for platform probes.

If `dist/public` is missing (backend-only build), the server still boots and runs as a
pure API server.

---

## 2. Deploy on Railway

1. Push this repository to GitHub.
2. In Railway: **New Project → Deploy from GitHub repo**.
3. Set the service **Root Directory** to `Legends-Of-Valor` if the repo is a monorepo.
4. Add a **PostgreSQL** database to the project (Railway → **New → Database → PostgreSQL**).
5. Open the app service → **Variables** and add:

   | Variable         | Required | Value |
   |------------------|----------|-------|
   | `DATABASE_URL`   | Yes      | `${{Postgres.DATABASE_URL}}` (Railway reference variable) |
   | `JWT_SECRET`     | Yes      | Long random string used to sign JWTs |
   | `GOOGLE_API_KEY` | Yes      | Google Generative AI key for the Story Guide |
   | `NODE_ENV`       | Yes      | `production` |
   | `FRONTEND_URL`   | No       | Only needed if the browser hits a different origin than the app itself |
   | `DATABASE_SSL`   | No       | `true`/`false` to override SSL detection (see below) |

   `PORT` is injected by Railway — do not set it.

6. `railway.json` and `nixpacks.toml` are already configured:
   - **Install**: `npm ci --include=dev`
   - **Build**: `npm run build` (API **and** SPA; `script/verify-build.mjs` fails the
     build if `dist/public/index.html` is missing)
   - **Start**: `npm run start`
   - **Health check**: `/api/health`

   > **Build output is never committed.** `dist/` is ignored (repo-root
   > `.gitignore`). A stale `dist/index.cjs` used to be checked in, and a deploy
   > whose build step was skipped silently ran that old bundle — an API-only
   > server with `/` answering the health JSON. `npm start` now verifies the
   > build first, so a half-built deploy fails loudly instead of serving an old
   > bundle.
   >
   > **Verify a deploy with `/api/health`:** it reports `commit` (the deployed
   > git SHA) and `spa` (`true` only when `dist/public/index.html` exists). If
   > `spa` is `false`, the game is not in that deployment.
   >
   > **Deploying the wrong branch is the usual cause of an "API-only" deploy.**
   > Railway builds the branch its service points at, so the config files above
   > must exist on that branch. If the service still answers `/api/health` with
   > `{"status":"ok"}` while `/` 404s, check (a) the service's **Source → Branch**,
   > (b) that no custom **Build/Start command** is set in the service settings
   > (they override the checked-in config), and (c) the deploy log for
   > `serving built SPA from dist/public`.

   > **Deploying from the repository root instead?** The root `nixpacks.toml` /
   > `package.json` scripts are kept in sync and also build the SPA
   > (`npm run build` → backend **and** `dist/public`). A backend-only build
   > (`npm run build:backend`) leaves the service answering `/api/health` with
   > `{"status":"ok"}` while `/` returns 404 — the startup log then prints
   > `[static] frontend build not found`.
7. Apply the schema to the new database **once** (Railway dashboard → service → **⋯ →
   Run command**, or locally with the Railway CLI):

   ```bash
   npm run db:push
   ```

8. Deploy, then open the generated Railway domain. The game loads on that single URL.

### Database SSL

`server/db.ts` enables SSL automatically in production **except** for local/private
hosts (`localhost`, `127.0.0.1`, `db`, `*.internal`, including Railway's
`*.railway.internal`), which reject SSL handshakes. If your provider needs the opposite
of what is detected, set `DATABASE_SSL=true` or `DATABASE_SSL=false`.

### WebSockets

Railway keeps connections open, so live features (guild chat, PvP invites) work without
extra configuration.

---

## 3. Any other Node host

The same two commands are enough:

```bash
npm install --include=dev && npm run build
npm start
```

Set `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_API_KEY`, `NODE_ENV=production` and the
platform-provided `PORT`. Nothing else is required — the server serves the SPA itself.

---

## 4. Verify a deployment

```bash
curl -s https://<your-domain>/api/health     # {"status":"ok",...}
curl -s https://<your-domain>/ | head -c 200 # <!DOCTYPE html>…
```

Then in the browser: register/sign in, open the World Map, fight one tower floor, and
send one message in the Story Guide.

---

## Environment Variable Summary

| Variable         | Required | Notes |
|------------------|----------|-------|
| `DATABASE_URL`   | Yes      | Postgres connection string |
| `JWT_SECRET`     | Yes      | Secret for signing JWTs |
| `GOOGLE_API_KEY` | Yes      | AI Story Guide / tutorial content |
| `NODE_ENV`       | Yes      | `production` on the host |
| `PORT`           | Host-set | Injected by the platform |
| `FRONTEND_URL`   | No       | Exact origin allowed by CORS when the API is called cross-origin |
| `DATABASE_SSL`   | No       | `true`/`false` override for SSL detection |

---

## Build Commands Reference

| Command                 | Description |
|-------------------------|-------------|
| `npm run build`         | Builds the API and the SPA |
| `npm run build:backend` | Builds only the API (`dist/index.cjs`) |
| `npm run build:frontend`| Builds only the SPA (`dist/public`) |
| `npm start`             | Runs the production server |
| `npm run db:push`       | Syncs the Drizzle schema to the database |
| `npm run check`         | TypeScript type check |

---

## Notes

- The SPA is a PWA with a service worker; after a deploy, a hard refresh (or the
  auto-update prompt) picks up new assets.
- `dist/` is a build artifact — the host rebuilds it on every deploy.
- `vercel.json`, `render.yaml` and the split Vercel + Render setup are legacy and no
  longer needed for this single-service deployment.

---

## Local Development

```bash
npm run dev
```

The Vite dev server proxies `/api` to the local Express server on port 5000.
