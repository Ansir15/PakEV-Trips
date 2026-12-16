# PakEV Trips

A simple, mobile-first electric vehicle (EV) trip planner built for Pakistan.

## Run locally in 3 commands

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. By default, `USE_MOCK_DATA=true` runs the app completely offline using built-in Pakistan vehicle, charging stop, and destination seed data.

## Optional: Run with local PostgreSQL + PostGIS

1. Start PostgreSQL + PostGIS with Docker:

   ```bash
   docker compose up -d
   ```

2. Run the Drizzle + PostGIS migrations and seed the Pakistan EV dataset:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

   To wipe and re-seed local data cleanly at any time, run:

   ```bash
   npm run db:reset
   ```

3. Set `USE_MOCK_DATA=false` in `.env.local` and restart `npm run dev`.

## Useful scripts

- `npm run lint` — run ESLint across the project
- `npm run typecheck` — run TypeScript strict checks (`tsc --noEmit`)
- `npm run test` — run unit and component tests with Vitest
- `npm run test:e2e` — run end-to-end browser tests with Playwright
- `npm run build` — create a production Next.js build

## Architecture

- `src/app` — Next.js App Router pages, layouts, and API route handlers
- `src/features/*` — feature-specific modules (`vehicles`, `chargers`, `trip-planner`)
- `src/components/ui` — reusable design-system components (deep green primary, soft orange accent, Inter font, light/dark mode)
- `src/content/copy.ts` — single source of truth for all simple-English user-facing text
- `src/db` — Drizzle ORM schema (`vehicles`, `charging_stations`, `destinations`), PostGIS geometry columns, and Pakistan seed data
- `src/server/adapters` — external service and catalog adapter interfaces with offline mock implementations
- `src/lib` — environment validation (`env.ts` with Zod) and shared utilities
