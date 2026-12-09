# smart-prh

Monitoring pipa resapan horisontal: the Smart-PRH dashboard (see `PRD Dasbor Smart-PRH.md`).

Next.js + TypeScript, Tailwind CSS, `@supabase/supabase-js`, SVG charts drawn by the app, and an SVG side view of the model.

## Pages

| URL | For |
| --- | --- |
| `/` | Exhibition view: one lamp per sensor (S3 gutter, S2 inlet, S1 infiltration) with its level, rainfall, side view of the model, last-hour history |
| `/tech` | Team view: connection status, last data, last 50 rows, history |
| `?demo=1` | Selects Simulation (same as the header switch) |
| `?scenario=heavy` | Picks a simulation scenario (ids below) |
| `?lang=id` / `?lang=en` | Picks the language |

## Languages

Both pages are in Indonesian and English, switched with the **ID | EN** control in the header. Indonesian is the default; the choice is kept in the browser. All text is in `src/lib/i18n.ts` (one object per language, type-checked to have the same keys). Error messages from Supabase and the table's column names stay as they are.

## One screen, no scrolling

On landscape screens (1000 px and wider, at least 520 px tall) the exhibition page fits the screen height: header, the three lamp cards, then the model (with rainfall in its header) beside one history card whose three charts share a time axis. Lamps and values scale with the screen height, and at 720 px of height or less (a small tablet with the browser bars showing) the layout tightens: smaller header, cards and text, and no history title. Portrait tablets and phones stack the cards and scroll. `/tech` scrolls, because of its table.

## Live and Simulation

The header of both pages has a **Live | Simulation** switch; the choice is kept in the browser.

- **Simulation**: generated data every 5 s, Supabase is not used, a "Simulation" label stays visible. Rows have the device's shape and formulas: heights to 0.1 cm, lamp A the worse of S3 and S2, lamp B from S1, rain in whole tips of 0.28 mm (`RAIN_MM_PER_TIP`), `rain_mm` the rain since the previous row and `rain_mm_per_jam` the rain of the last minute × 60. The rainfall card's Total counts from the moment the simulation started ("Since simulation started"), so it only grows while the simulation runs; in Live it is the last 60 minutes. Only the cadence differs (5 s instead of 60 s), so in `/tech` a simulated row's `rain_mm` × 60 is not its `rain_mm_per_jam`.
- **Live**: data from Supabase. If live data is unavailable for 15 s (not configured, unreachable, no rows, or the newest row is older than 180 s), the screen falls back to simulation with a band saying why, keeps retrying live, and returns to live as soon as a fresh row arrives. Right after **Start session** it waits 90 s instead, because the device sends only once a minute. While the simulation is on screen the header shows the scenario menu (Auto demo during a fallback) and no session button; tap **Live** to bring up the Live screen with **Start session**, which stays for 15 s when there is no session.
- `/tech` always shows the live connection state and the last Supabase error, even while simulation is on screen.

### Simulation scenarios

With **Simulation** selected, a scenario menu appears in the header (both pages), grouped as Demo, Weather and Faults; the dots beside each entry are the lamps it ends on. The choice is kept in the browser. Switching does not reset the history: levels move from where they are to the new scenario over about a minute. Without live data the switch moves to Simulation by itself and plays Auto demo from normal rain, and moves back to Live when data arrives.

| Menu entry (id) | S3 · S2 · S1 | Shows |
| --- | --- | --- |
| Auto demo (`auto`) | changes | 20-minute loop that opens on normal rain: normal rain 5 min, heavy rain 5, inlet blocked 4, recovery 3, no rain 3 |
| No rain (`dry`) | red · red · green | Nothing comes in; the pipe is empty |
| Drizzle (`drizzle`) | yellow · yellow · green | Little water, soaks away at once |
| Normal rain (`normal`) | green · green · green | The system works well |
| Heavy rain (`heavy`) | green · green · yellow → red | More comes in than soaks away |
| Inlet blocked (`inlet-blocked`) | green · red · green | Water in the gutter but not flowing in |
| Infiltration clogged with sediment (`infiltration-blocked`) | green · green · red | Water cannot soak away and stays |

Targets per scenario: `src/lib/scenarios.ts`; the model that eases toward them: `src/lib/demo.ts`.

## Exhibition sessions

Test runs and exhibition runs land in the same `readings` table. A **session** limits what the screen shows to the exhibition:

- **Start session** (header, both pages, while the Live screen is up) records a start time in the `sessions` table. From then on only rows created after that moment are shown; earlier test rows are not deleted, just hidden.
- **Stop** needs a second tap within 4 s ("Tap again to stop"). Without an active session, the screen shows simulation.
- Sessions live in Supabase, so the tablet, a laptop and a phone all see the same one.
- If the `sessions` table does not exist yet, the app shows all readings and `/tech` says the table is missing.

## Setup

1. Supabase SQL Editor, once:

   ```sql
   alter table readings add column if not exists rain_mm real;
   alter table readings add column if not exists rain_mm_per_jam real;
   alter table readings add column if not exists lampu_a text;
   alter table readings add column if not exists lampu_b text;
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
- New rows: Realtime `INSERT` subscription. While Realtime is not connected the app refetches every 30 s; while it is connected a safety refetch runs every 15 s. Rows are merged by `id`.
- Back online / tab visible again: immediate refetch and resubscribe.
- No new row for more than 180 s (three send intervals): "Data stopped at hh:mm:ss" band, lamps dimmed and labelled "Last known". Every device timing derives from `SEND_INTERVAL_S = 60` in `src/lib/config.ts`.
- Rainfall: `rain_mm` is the rain since the previous row. **Total** is the sum of `rain_mm` over the rows of the last 60 minutes (an empty value counts as 0 in the sum), to one decimal place. **Intensity** is `rain_mm_per_jam` of the newest row, as the device computed it. Either shows a dash when the device sent no value.
- The page requests a screen wake lock where supported. Still set the tablet's screen timeout to never.

## Tuning

- Sensor maxima, timings: `src/lib/config.ts`
- Lamp thresholds and texts: `src/lib/lamps.ts`. The ESP32 (`main_program.ino`) has the same thresholds and sends the colours; change both together.

## Lamps

One lamp per sensor on the dashboard. The ESP32 drives two lamps and sends `lampu_a` (the worse colour of S3 and S2) and `lampu_b` (from the water height in S1). S1 shows `lampu_b` as sent. Lamp A cannot be split back into two sensors, so S3 and S2 are coloured from their levels with the device's thresholds.

| Sensor | Lamp | Green | Yellow | Red |
| --- | --- | --- | --- | --- |
| S3 gutter | Water source | ≥ 8 cm: water source present | 4–8 cm: water source low | < 4 cm: no water source |
| S2 inlet pipe | Inflow | ≥ 4 cm: water flowing in | 2–4 cm: weak inflow | < 2 cm: no water flowing in |
| S1 infiltration pipe | Infiltration | < 35 cm: infiltrating well | 35–60 cm: infiltration fair | ≥ 60 cm: infiltrating poorly |

Bars and chart axes end at the top of these ranges as measured on the model: 15 cm for S3, 8 cm for S2, 85 cm for S1 (`S*_MAX_CM` in `src/lib/config.ts`, beside the lamp thresholds). The sensors sit 51, 51 and 132 cm above the bottom of their vessels (`S*_JARAK_KOSONG_CM` in `main_program.ino`).

**Temporary S3 correction (9 December 2026).** S3 should take the empty gutter as 49 cm, not 51, so that a nearly empty gutter shows red. Until the ESP32 is changed, the dashboard subtracts 2 cm from `s3_cm` of every live row (`S3_LEVEL_CORRECTION_CM` in `src/lib/config.ts`, applied in `normalizeReading`), never going below 0. The S3 figure, bar, chart, model, lamp and the `/tech` table all use the corrected value; Supabase keeps what the device sent. The physical lamp A is still set by the device and can differ from the S3 lamp on screen near a threshold. Once the firmware has `S3_JARAK_KOSONG_CM = 49.0`, set the constant to 0.
- Model proportions (cm, assumed — measure the real model and edit): `src/components/model/dimensions.ts`
- Simulation data: `src/lib/demo.ts`; fallback delay: `FALLBACK_AFTER_MS` in `src/lib/config.ts`
