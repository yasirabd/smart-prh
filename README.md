# smart-prh

Monitoring pipa resapan horisontal: the Smart-PRH dashboard (see `PRD Dasbor Smart-PRH.md`).

Next.js + TypeScript, Tailwind CSS, `@supabase/supabase-js`, Recharts, Three.js via React Three Fiber (with a 2D SVG fallback).

## Pages

| URL | For |
| --- | --- |
| `/` | Exhibition view: lamps A and B, S1–S3, rainfall, 3D model, 10-minute history |
| `/tech` | Team view: connection status, last data, last 50 rows, history |
| `?demo=1` | Generated data every 5 s, Supabase not used ("Demo mode" stays visible) |
| `?model=2d` | Force the flat 2D model (use if the 3D model is unstable on the tablet) |

## Setup

1. Supabase SQL Editor, once:

   ```sql
   alter table readings add column if not exists rain_mm real;
   alter publication supabase_realtime add table readings;
   ```

2. Copy `.env.example` to `.env.local` and fill in the project URL and the **anon** key (never `service_role`). On Vercel, add the same two variables under Project → Settings → Environment Variables.

3. Run:

   ```sh
   npm install
   npm run dev      # http://localhost:3000
   npm run build && npm start
   ```

## How data flows

- On open: newest 300 rows of `readings`; history older than 10 minutes before the newest row is dropped from memory (newest 50 always kept for `/tech`).
- New rows: Realtime `INSERT` subscription. While Realtime is not connected the app refetches every 2 s; while it is connected a safety refetch runs every 15 s. Rows are merged by `id`.
- Back online / tab visible again: immediate refetch and resubscribe.
- No new row for more than 20 s: "Data stopped at hh:mm:ss" band, lamps dimmed and labelled "Last known".
- Rainfall intensity = rise in `rain_mm` over the last 60 s, scaled to mm/h; shows a dash after a device restart until 60 s of new data exist.
- The page requests a screen wake lock where supported. Still set the tablet's screen timeout to never.

## Tuning

- Sensor maxima, timings: `src/lib/config.ts`
- Lamp texts: `src/lib/lamps.ts`
- Model proportions (cm, assumed — measure the real model and edit): `src/components/model/dimensions.ts`
- Demo data: `src/lib/demo.ts`
