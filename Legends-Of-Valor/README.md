# Legends of Valor

An epic dark-fantasy browser RPG built with React, Express, TypeScript, and PostgreSQL.

---

## Project Structure

```
Legends-Of-Valor/
├── client/                 # React 18 + Vite frontend (SPA)
│   ├── src/
│   │   ├── pages/          # All game pages (base, guild, combat, shop …)
│   │   ├── components/     # Shared UI components (shadcn/ui)
│   │   ├── hooks/          # Custom React hooks
│   │   └── lib/            # queryClient, API helpers
│   └── index.html
├── server/                 # Express + TypeScript backend (API)
│   ├── index.ts            # Server entry — HTTP, CORS, logging, port
│   ├── routes.ts           # All REST API routes (~8 000 lines)
│   ├── auth.ts             # JWT auth middleware
│   ├── db.ts               # Drizzle ORM / PostgreSQL pool
│   ├── storage.ts          # Data-access layer
│   ├── game-ai.ts          # Google Gemini AI Game Master
│   └── vite.ts             # Vite dev-server middleware (dev only)
├── shared/
│   └── schema.ts           # Drizzle table definitions shared by client + server
├── script/
│   └── build.ts            # esbuild bundler for the backend
├── dist/                   # Production build output
│   ├── index.cjs           # Compiled backend (single CJS bundle)
│   └── public/             # Compiled frontend (static assets)
├── .env.example            # Template for required environment variables
├── vercel.json             # Vercel deployment config (frontend)
├── railway.json            # Railway deployment config (backend)
├── render.yaml             # Render deployment config (backend)
├── nixpacks.toml           # Nixpacks build config for Railway
├── drizzle.config.ts       # Drizzle Kit migrations config
└── DEPLOYMENT.md           # Step-by-step platform deployment guide
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20 LTS or later |
| npm | 10+ (bundled with Node 20) |
| PostgreSQL | 15+ (or any hosted provider) |

---

## Local Development

### 1. Install dependencies

```bash
cd Legends-Of-Valor
npm install
```

### 2. Set environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in the values (see comments inside the file).
At minimum you need `DATABASE_URL` and `JWT_SECRET`.

### 3. Push the database schema

```bash
npm run db:push
```

This creates all tables in the PostgreSQL database pointed to by `DATABASE_URL`.

### 4. Start the development server

```bash
npm run dev
```

This starts the Express server (which also proxies Vite HMR) on **port 5000**.
Open [http://localhost:5000](http://localhost:5000) in your browser.

---

## Build for Production

```bash
# Build the backend → dist/index.cjs
npm run build:backend

# Build the frontend → dist/public
npm run build:frontend

# Or build both at once
npm run build
```

### Run the production build locally

```bash
# Start the compiled server
NODE_ENV=production DATABASE_URL=... JWT_SECRET=... npm start
```

`npm run build` builds both the API (`dist/index.cjs`) and the SPA (`dist/public`), and
`npm start` serves both from one server — the whole game on a single URL.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Long random secret for signing JWTs |
| `FRONTEND_URL` | No | Exact origin allowed by CORS — only needed when the API is called from a different origin than the app itself |
| `GOOGLE_API_KEY` | Yes | Google Generative AI key for the AI Game Master |
| `PORT` | No | Server port (default: `5000`) |
| `NODE_ENV` | No | `development` or `production` (default: `development`) |
| `DATABASE_SSL` | No | `true`/`false` override for database SSL detection |

---

## Deploying to Railway

The whole game runs as one Node service — API and SPA on the same origin.

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the full step-by-step guide.

```bash
# Install the Railway CLI
npm i -g @railway/cli
railway login
railway link

# Deploy
railway up
```

`railway.json` and `nixpacks.toml` are already configured: build `npm run build`, start `npm run start`, health check `/api/health`. Add a PostgreSQL database and set `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_API_KEY` and `NODE_ENV=production`.

The schema is created automatically on first boot: `npm start` runs `script/ensure-db.mjs`, which applies the SQL in `migrations/` while the database is still empty, so a fresh database never starts without tables (no manual `npm run db:push` needed). Once the schema exists the step does nothing, so later deploys never auto-apply destructive schema changes to live player data.

The tables are always created in the `public` schema, and the server pins every connection to `public` (`search_path=public`). That matters on managed databases whose role name matches an existing schema — Postgres searches `"$user"` before `public`, so a leftover `LOV` schema from an earlier deploy would otherwise shadow the real tables and every query would fail with `relation "accounts" does not exist`.

After changing `shared/schema.ts`, regenerate the SQL before deploying:

```bash
npm run db:generate   # writes a new file in migrations/
```

---

## API Health Check

```
GET /api/health
```

Returns `{ "status": "ok", "timestamp": "..." }`. Used by Railway and Render for liveness probes.

---

## Database Migrations

```bash
# Push schema changes to the database
npm run db:push

# (requires DATABASE_URL to be set in the environment)
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 7, TailwindCSS, shadcn/ui, Wouter, TanStack Query |
| Backend | Express 4, TypeScript, tsx (dev), esbuild (prod) |
| Database | PostgreSQL, Drizzle ORM |
| Auth | JWT (Bearer token + httpOnly cookie) |
| AI | Google Gemini 1.5 Flash |
| Deployment | Vercel (frontend), Render / Railway (backend) |
