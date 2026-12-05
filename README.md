# smart-prh

Monitoring pipa resapan horisontal: the Smart-PRH dashboard (see `PRD Dasbor Smart-PRH.md`).

Next.js + TypeScript, Tailwind CSS, `@supabase/supabase-js`, Recharts, and an SVG side view of the model.

## Pages

| URL | For |
| --- | --- |
| `/` | Exhibition view: lamps A and B, S1–S3, rainfall, side view of the model, last-hour history |
| `/tech` | Team view: connection status, last data, last 50 rows, history |
| `?demo=1` | Generated data every 5 s, Supabase not used ("Demo mode" stays visible) |

## Setup

1. Supabase SQL Editor, once:

   ```sql
   alter table readings add column if not exists rain_mm real;
   alter publication supabase_realtime add table readings;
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
- Demo data: `src/lib/demo.ts`
