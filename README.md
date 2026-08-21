# 🌼 Virtual Atham — Collaborative 3D Onam Pookkalam

A festive website where our Discord community colours in **one shared, interactive 3D Pookkalam** together. Each member signs in with Discord, picks a traditional flower colour, **confirms**, and watches their petal *bloom* onto the carpet — fills appear for everyone within a couple of seconds.

Built with **React 19 + Vite + TypeScript + Tailwind v4 + three.js (React Three Fiber)** on the front end, and **Prisma Postgres** behind **Vercel serverless API routes** (`/api`) on the back end.

![Preview](src/generated/preview.svg)

---

## How it works

- **The design is generated, not hand-drawn.** `scripts/generate-pookkalam.ts` recreates a traditional Athapookkalam — a chakra centre, a violet petal flower, big orange/yellow lotus petals, dense radial marigold "sunburst" bands, maroon rings, and a pink border — as ~420 vector sections, each with a hinted "correct" flower colour (guided colour-by-number). It's the single source of truth for both the 3D scene and the database seed.
- **Each section is an extruded 3D "flower-mound" tile.** Members orbit / tilt / zoom the carpet and click a tile to colour it.
- **Confirm before paint.** Clicking a tile shows a small confirmation prompt; the colour + bloom animation commit only on **Confirm**.
- **One shared carpet.** Fills go through a single validated serverless route, and every client polls a snapshot every ~2s so the carpet fills up live for all.

## Architecture

```
Browser (Vite SPA, R3F)
  ├─ GET  /api/carpet         every ~2s   → snapshot of painted cells (polling = "realtime")
  ├─ POST /api/paint          on confirm  → validated write (auth + rate-limit + upsert)
  ├─ GET  /api/leaderboard                → top contributors
  └─ GET  /api/auth/login|callback|me|logout  → Discord OAuth + JWT session cookie
         │
     Vercel serverless functions  ──(Prisma Client + Accelerate)──►  Prisma Postgres
```

- **Realtime = polling.** Simple and serverless-friendly. The painter sees their own fill instantly (optimistic); others within ~2s.
- **Auth = Discord OAuth**, implemented in `/api/auth/*`, issuing a signed **JWT session cookie** (via `jose`). Members are stored in the `Profile` table.
- **Validated writes only.** `/api/paint` checks the session, validates the section + colour against the generated design, rate-limits (>15 fills / 10s → 429), then upserts with a monotonic `version` (last-write-wins). The client can't write to the DB any other way.

---

## Setup

### 1. Install & generate the design
```bash
npm install            # also runs `prisma generate`
npm run generate       # writes src/generated/pookkalam.geometry.ts + preview.svg
```

### 2. Create a Prisma Postgres database
1. In the [Prisma Data Platform](https://console.prisma.io), create a **Prisma Postgres** database.
2. Copy its connection string (a `prisma+postgres://...` URL) — this is your `DATABASE_URL`.

### 3. Create a Discord OAuth app
1. At [discord.com/developers/applications](https://discord.com/developers/applications) → **OAuth2**, note the **Client ID** and **Client Secret**.
2. Add redirect URLs (**OAuth2 → Redirects**):
   - `http://localhost:5173/api/auth/callback` (local dev)
   - `https://<your-domain>/api/auth/callback` (production)

### 4. Configure env
```bash
cp .env.example .env.local     # then fill in the values
```
| Variable | What |
| --- | --- |
| `DATABASE_URL` | Prisma Postgres connection string |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | from the Discord app |
| `AUTH_SECRET` | any long random string — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

### 5. Create tables & seed
```bash
npm run db:push        # create tables from prisma/schema.prisma
npm run db:seed        # load the ~420 sections from the generated geometry
```

### 6. Run locally
```bash
npm run dev            # Vite serves the app AND the /api routes (see vite.config.ts)
```
Open <http://localhost:5173>. (Dev also works without a DB for **visual** checks — see below.)

### 7. Deploy to Vercel
Import the repo, set the four env vars in Vercel (Project Settings → Environment Variables), and deploy. Vercel runs the `/api` files as serverless functions and `vercel.json` handles SPA routing. Run `npm run db:push` / `npm run db:seed` against the production `DATABASE_URL` once (locally with the prod URL, or via a one-off script).

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (app + `/api`) |
| `npm run generate` | Rebuild geometry + SVG preview |
| `npm run build` | `prisma generate` + type-check + Vite build |
| `npm run db:push` | Create/update DB tables from the schema |
| `npm run db:seed` | Seed the `sections` table |

**Dev-only visual preview** (no login/DB needed): `http://localhost:5173/?preview` for the empty carpet, or `?preview=filled` for a mostly-coloured one. Stripped from production builds.

---

## Notes

- **Reconciliation.** Every update carries a monotonic `version`; the client applies an update only if it's newer, so optimistic / local / polled states converge.
- **Performance.** Only the tile that changed re-renders; bloom animations run in the render loop and settle to static. Honours `prefers-reduced-motion`.
- **Polling load.** ~700 members polling every 2s is a lot of requests for a serverless function; it's fine for a time-boxed event, and `/api/carpet` is a single cheap query. If needed, raise the interval in `src/lib/polling.ts` or add a short Accelerate cache TTL.
- **Changing the design/palette.** Edit `scripts/generate-pookkalam.ts` / `src/lib/palette.ts`, run `npm run generate`, then re-run `npm run db:seed`. Keep the `PaletteColor` enum in `prisma/schema.prisma` in sync with `src/lib/palette.ts`.
