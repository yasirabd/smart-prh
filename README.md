# smart-prh

Monitoring pipa resapan horisontal: the Smart-PRH dashboard (see `PRD Dasbor Smart-PRH.md`).

Next.js + TypeScript, Tailwind CSS, `@supabase/supabase-js`, Recharts, and an SVG side view of the model.

## Pages

| URL | For |
| --- | --- |
| `/` | Exhibition view: lamps A and B, S1–S3, rainfall, side view of the model, last-hour history |
| `/tech` | Team view: connection status, last data, last 50 rows, history |
| `?demo=1` | Selects Simulation (same as the header switch) |

## Live and Simulation

The header of both pages has a **Live | Simulation** switch; the choice is kept in the browser.

- **Simulation**: generated data every 5 s, Supabase is not used, a "Simulation" label stays visible.
- **Live**: data from Supabase. If live data is unavailable for 15 s (not configured, unreachable, no rows, or the newest row is older than 150 s), the screen falls back to simulation with a band saying why, keeps retrying live, and returns to live as soon as a fresh row arrives. Right after **Start session** it waits 90 s instead, because the device sends only once a minute.
- `/tech` always shows the live connection state and the last Supabase error, even while simulation is on screen.

## Exhibition sessions

Test runs and exhibition runs land in the same `readings` table. A **session** limits what the screen shows to the exhibition:

- **Start session** (header, both pages, while Live is selected) records a start time in the `sessions` table. From then on only rows created after that moment are shown; earlier test rows are not deleted, just hidden.
- **Stop** needs a second tap within 4 s ("Tap again to stop"). Without an active session, the screen shows simulation.
- Sessions live in Supabase, so the tablet, a laptop and a phone all see the same one.
- Rainfall "Since session start" subtracts the first session row's `rain_mm`.
- If the `sessions` table does not exist yet, the app shows all readings and `/tech` says the table is missing.

## Setup

1. Supabase SQL Editor, once:

   ```sql
   alter table readings add column if not exists rain_mm real;
   alter publication supabase_realtime add table readings;

   create table if not exists sessions (
     id bigint generated always as identity primary key,
     started_at timestamptz not null default now(),
     ended_at timestamptz
   );
   alter table sessions enable row level security;
   create policy "anon read sessions"  on sessions for select to anon using (true);
   create policy "anon start sessions" on sessions for insert to anon with check (true);
   create policy "anon stop sessions"  on sessions for update to anon using (true) with check (true);
   alter publication supabase_realtime add table sessions;
   ```

2. Copy `.env.example` to `.env.local` and fill in the project URL and the **anon** key (never `service_role`). For hosting, see the Cloudflare Pages section below.

3. Run:

   ```sh
   npm install
   npm run dev      # http://localhost:3000
   npm run build    # static site in out/
   ```

## Deploy to Cloudflare Pages

The app is a static export (`output: "export"`), so Pages serves plain files from `out/`; there is no server.

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick this repository.
2. Build settings:
   - Framework preset: **None** (not "Next.js", which expects a server build)
   - Build command: `npm run build`
   - Build output directory: `out`
3. Environment variables (Production **and** Preview), set before the first build because `NEXT_PUBLIC_*` values are baked in at build time:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NODE_VERSION` = `22` (also pinned in `.nvmrc`)
4. Save and deploy. The site appears at `https://<project>.pages.dev`; `/tech` and `/?demo=1` work there too.

After changing an environment variable, retry the deployment so the new value is built in.

## How data flows

- The ESP32 sends one row per minute.
- On open: newest 300 rows of `readings`; history older than 60 minutes before the newest row is dropped from memory (newest 50 always kept for `/tech`).
- New rows: Realtime `INSERT` subscription. While Realtime is not connected the app refetches every 2 s; while it is connected a safety refetch runs every 15 s. Rows are merged by `id`.
- Back online / tab visible again: immediate refetch and resubscribe.
- No new row for more than 150 s (two missed rows plus slack): "Data stopped at hh:mm:ss" band, lamps dimmed and labelled "Last known".
- Rainfall intensity = rise in `rain_mm` over the last 60 s, scaled to mm/h; shows a dash after a device restart until 60 s of new data exist.
- The page requests a screen wake lock where supported. Still set the tablet's screen timeout to never.

## Tuning

- Sensor maxima, timings: `src/lib/config.ts`
- Lamp texts: `src/lib/lamps.ts`
- Model proportions (cm, assumed — measure the real model and edit): `src/components/model/dimensions.ts`
- Simulation data: `src/lib/demo.ts`; fallback delay: `FALLBACK_AFTER_MS` in `src/lib/config.ts`
