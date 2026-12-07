# Smart-PRH Dashboard PRD

Dec 3, 2026 · @Yasir · updated Dec 6, 2026

## 1. Executive summary

The dashboard must be ready on a tablet by Saturday, 5 December 2026. Because time is short, this PRD puts the five requested views (lamps, sensor values, rainfall, history charts, model drawing) in a strict priority order (see section 5).

**Problem.** The ESP32 on the Smart-PRH model sends readings from three sensors to Supabase, but no screen shows them yet. Exhibition visitors cannot see whether water is entering and infiltrating properly, and the team cannot check whether data is actually arriving.

**Solution.** A web app that reads the `readings` table in Supabase and shows three lamps (one per sensor), the three sensor values, rainfall, a history chart, and a side-view drawing of the model. It has two pages: an exhibition view for visitors and judges, and a technical view for the team.

**Success criteria**

| Measure | Target |
| --- | --- |
| Delay from a new row landing in Supabase to the lamp colour changing on screen | 3 seconds at most |
| Readability of the exhibition view | sensor values at least 56 px tall, lamp colour names at least 40 px, lamp diameter at least 110 px (three lamps side by side) on a 1280 × 800 screen, so they read from 2 metres |
| Endurance | runs for 8 hours without a manual reload |
| Recovery after an internet drop | reconnects by itself within 10 seconds of the internet returning |
| Honest data | a "data stopped" warning appears when no new row has arrived for more than 180 seconds (three missed rows at one row per minute) |

The 3-second delay is checked by comparing a row's `created_at` with the tablet clock at the moment the lamp changes.

## 2. User experience and functionality

### Personas

- **Exhibition visitors and judges.** Non-specialists standing 1–2 metres from the tablet for less than a minute. They need to see at once whether water is entering and whether it is infiltrating.
- **Smart-PRH team members.** They set up and look after the model. They need to know whether the ESP32 is still sending data and what each sensor's raw value is.

### Pages

| Path | For | Contents |
| --- | --- | --- |
| `/` | Visitors and judges | Three lamps with their sensor values, rainfall card, model drawing, history chart |
| `/tech`nical | Team | Connection status, time of last data, table of the last 50 rows, history chart |

Both pages are laid out for a tablet in landscape. On `/`, the three lamp cards fit on one screen without scrolling at 1280 × 800 (assumed, since the tablet model is not yet known); the model drawing and charts sit beside or below them. All on-screen text is in English.

### Visual design

The look is clean and minimal, in the spirit of Apple's Human Interface Guidelines: a lot of empty space, large type, and very few colours.

- **Type:** the system font stack, so the page uses San Francisco on Apple devices and Roboto on Android. Two weights only, regular and semibold.
- **Colour:** neutral background and cards, plus one accent colour. Green, yellow, and red are used only for the lamps.
- **Cards:** corner radius 20 px, no heavy borders, spacing on an 8 px grid.
- **Themes:** light and dark, following the tablet's setting.
- **Contrast:** all text at least 4.5:1 against its background.
- **Motion:** transitions last 200–300 ms and are switched off when the device asks for reduced motion.

### User stories and acceptance criteria

**US-1. As a visitor, I want to see one lamp per sensor so that I know whether there is a water source, whether water flows in, and whether the horizontal pipe infiltrates well.**

- Three lamps sit side by side in the order water flows: S3 gutter ("Water source"), S2 inlet pipe ("Inflow"), S1 infiltration pipe ("Infiltration").
- Colours are green, yellow, or red (stored as `hijau`, `kuning`, `merah`). The ESP32 sends two lamp columns: `lampu_a`, the worse colour of S3 and S2, and `lampu_b`, from the water height in S1. The S1 lamp shows `lampu_b` of the newest row. Lamp A cannot be split back into two sensors, so the S3 and S2 lamps are coloured from their levels with the device's thresholds below.
- Under each lamp, one sentence says what the colour means, for example "No water flowing in".
- Colour is not the only signal: the colour name is also written as text.
- Any value outside those three colours is shown grey with the text "No data yet".

The ESP32 sets each colour from the water level. The sentence under each lamp comes from this table, because the database stores only the colour:

| Lamp | `hijau` (green) | `kuning` (yellow) | `merah` (red) |
| --- | --- | --- | --- |
| S3 · Water source | ≥ 8 cm · Water source present | 4–8 cm · Little water in the gutter | < 4 cm · No water source |
| S2 · Inflow | ≥ 4 cm · Water is flowing in | 2–4 cm · Little water flowing in | < 2 cm · No water flowing in |
| S1 · Infiltration | < 35 cm · Water level low | 35–60 cm · Water level medium | ≥ 60 cm · Water level high |

For S1 more water is worse: water that stays high in the infiltration pipe means the horizontal pipe is not letting it into the soil.

While the data-stopped warning is active, all lamps are dimmed to 40% opacity and labelled "Last known", so a stale colour is never shown as current. After 15 more seconds the screen falls back to simulation (US-6).

**US-2. As a visitor, I want to see the water level at three points so that I understand where the lamp colours come from.**

- Each lamp card also shows its sensor: S3 gutter, S2 inlet pipe, S1 infiltration pipe.
- Each card shows the value in cm with one decimal place, on a scale coloured with the lamp's green, yellow and red zones and a marker at the current level. The history charts show the same zones behind the line.
- An empty value (`null`) is shown as a dash, not 0.

**US-3. As a visitor, I want to see a drawing of the model so that I can match the screen to the model in front of me.**

- A flat 2D side view (SVG) shows the gutter, inlet pipe, infiltration pipe, and perforated pipe in their real proportions, with the ground line.
- The water level in the gutter, inlet pipe, and infiltration pipe follows `s3_cm`, `s2_cm`, and `s1_cm`. The perforated pipe fills as S1 rises, up to the pipe's diameter.
- Each part is labelled with its sensor and current value, for example "S3 Gutter 22.4 cm".
- Level changes are animated over 0.5 seconds, and not animated when the device asks for reduced motion.

Changed on 6 December 2026: the 3D model (Three.js) was dropped in favour of the 2D drawing. It is lighter on the tablet, needs no WebGL, and has no frame-rate risk.

**US-4. As a visitor or team member, I want to see a history chart so that I know whether the water is rising or falling.**

- Three small line charts, one per sensor, covering the last hour (about 60 points at one row per minute; each point is marked).
- Each chart has its own vertical axis from 0 to that sensor's maximum: 85 cm for S1, 8 cm for S2, 15 cm for S3 (the top of the lamp ranges measured on the model, 7 December 2026). On one shared axis, S2 would be a flat line.
- Horizontal axis in hours:minutes, labelled every 10 minutes, in the tablet's local time.
- New points are added without reloading the page.
- Points older than 60 minutes are dropped from memory, so the page does not grow over an 8-hour run.

**US-5. As a team member, I want to know whether data is still flowing so that I can fix the device quickly.**

- Both pages show the time of the last data, for example "4 seconds ago".
- When no new row has arrived for more than 180 seconds, a warning band appears: "Data stopped at hh:mm:ss".
- The `/tech`nical page shows the connection status and a table of the last 50 rows with every column.

All times are shown in the tablet's local time.

If the table has no rows yet, both pages show "Waiting for first data" instead of empty cards, with any Supabase error and a countdown to the simulation fallback (US-6). The `/tech`nical page always shows the live connection state and the last error, even while simulation is on screen.

**US-6. As a team member, I want a simulation mode so that the screen can still be shown if the device is not ready.**

- A "Live | Simulation" switch sits in the header of both pages. The choice is kept in the browser across pages and reloads. The path `/?demo=1` also selects simulation.
- Simulation shows generated data that changes every 5 seconds without touching Supabase. This is deliberately faster than the device's one row per minute, so the screen visibly moves.
- With Live selected, the screen switches to simulation by itself when live data is unavailable for 15 seconds: Supabase not configured or unreachable, no rows yet, or the newest row older than the data-stopped threshold. Right after Start session it waits 90 seconds instead (one device interval plus slack) for the first row. A band says why. Live keeps being retried in the background, and the screen returns to live data as soon as a fresh row arrives.
- While simulation is on screen, the label "Simulation" is always visible, with the scenario or Auto demo phase.
- With Simulation selected, a scenario menu sits in the header: Auto demo, No rain, Drizzle, Normal rain, Heavy rain, Inlet blocked, Infiltration clogged with sediment. Each moves the levels smoothly from where they are to that scenario, and a line in the model card explains it for visitors. Without live data the switch moves to Simulation by itself and plays Auto demo starting in normal rain, and returns to Live when data arrives. (Added on 6 December 2026.)
- On landscape screens the exhibition page shows everything in one screen height, without scrolling. (Added on 6 December 2026.)
- Both pages are available in Indonesian and English, switched with an ID | EN control in the header; the choice is kept in the browser. (Added on 6 December 2026.)

Changed on 6 December 2026: the demo mode became this Live/Simulation switch with automatic fallback.

**US-7. As a visitor, I want to see how much rain has fallen so that I can relate the water levels to the rain.**

- A card titled "Rainfall" shows two numbers.
- **Total:** the sum of `rain_mm` over the rows of the last 60 minutes, in mm with one decimal place. Each row's `rain_mm` is the rain that fell since the previous row, about one minute. An empty value counts as 0 inside the sum.
- **Intensity:** `rain_mm_per_jam` of the newest row, in mm per hour. The device computes it; the dashboard does not.
- Both columns can be empty: no gauge fitted, or the first row after boot, which has `rain_mm` but no `rain_mm_per_jam`. Total shows a dash when no row in the range has a value, and Intensity when the newest row has none. Never 0 in their place.
- Simulation generates rainfall values too.

Known limit: intensity moves in steps of one tip. With a gauge of about 0.66 mm per tip, one tip inside the 60-second window equals about 40 mm per hour, so the figure jumps between 0, 40, and 80. A 5-minute window would cut the step to about 8 mm per hour, at the cost of reacting more slowly.

**US-8. As a team member, I want to start and stop an exhibition session so that visitors see only exhibition data, not our test runs.**

- While the Live screen is up, the header of both pages shows "Start session", or the running session ("Session 09:12 · 1 h 20 min") with a "Stop" button.
- Start records a row in the `sessions` table; its `started_at` uses the database clock, the same clock as `readings.created_at`.
- While a session is active, lamps, sensor cards, charts, the rainfall card and the `/tech`nical table use only rows created since its start. Earlier rows stay in the database but are not shown.
- Stop needs a second tap within 4 seconds ("Tap again to stop"), so a visitor cannot end the session by accident.
- With no active session, the screen shows simulation (Auto demo, with the scenario menu and no session button) and the band "No active session. Choose Live to start one." Tapping Live brings up the Live screen with "Start session" for 15 seconds, then the simulation returns if no session was started.
- The rainfall total covers the session's rows of the last 60 minutes.
- Sessions are stored in Supabase, so every device shows the same session. A start or stop on one device reaches the others through Realtime, or within 15 seconds by refetch.
- If the `sessions` table does not exist, the app shows all readings and the `/tech`nical page says the table is missing.

Added on 6 December 2026.

### Non-goals

- Login or user accounts.
- Controlling the device from the app.
- Notifications to phone, email, or WhatsApp.
- Changing lamp thresholds from the app. Lamp rules are computed on the ESP32.
- Exporting data to CSV or Excel.
- More than one model or one device.
- An Android or iOS app.

## 3. AI system requirements

Not applicable. The app only displays sensor data and uses no AI model.

## 4. Technical specifications

### Architecture

1. The ESP32 reads the three level sensors, counts the tips of the rain gauge, computes the lamp colours, and adds one row to the `readings` table through the Supabase REST API.
2. Supabase stores the row and broadcasts it through Realtime.
3. The web app in the tablet's browser fetches the history when it opens, then subscribes to Realtime for new rows.
4. If Realtime fails to connect, the web app falls back to refetching every 30 seconds.

All data reads happen in the browser. There is no extra server beyond page hosting.

### Tech stack (approved)

| Part | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js with TypeScript, built as a static export | The chosen form is a framework web app; the static export (`out/`) runs on any static host with no server |
| Styling | Tailwind CSS | Quick for two pages |
| Data | `@supabase/supabase-js` | Official client, supports Realtime |
| Chart | SVG drawn by the app | Three line charts need little code, and the line and figures can glide to each new reading (600 ms) |
| Model drawing | SVG in React | A side view of the pipes with live water levels; light and works on any tablet (replaced the Three.js 3D model on 6 December 2026) |
| Hosting | Cloudflare Pages | Free, commercial use allowed on the free plan, unlimited bandwidth, and linked to the Git repository (replaced Vercel on 6 December 2026) |

### Supabase integration

The `readings` table is already defined in the assembly guide:

| Column | Type | Contents |
| --- | --- | --- |
| `id` | bigint | Sequence number |
| `created_at` | timestamptz | Time the row was created |
| `s1_cm` | real | Infiltration pipe |
| `s2_cm` | real | Inlet pipe |
| `s3_cm` | real | Gutter |
| `lampu_a` | text | Lamp A, the worse colour of S3 and S2: `hijau`, `kuning`, or `merah` |
| `lampu_b` | text | Lamp B, from the water height in S1. Empty until S1 has been read once |
| `rain_mm` | real | Rain since the previous row (about one minute), in mm. Empty without a gauge |
| `rain_mm_per_jam` | real | Rain intensity computed on the device, in mm per hour. Empty without a gauge and on the first row after boot |

- **Initial load:** the newest rows, capped at 300, ordered by `created_at` descending. The dashboard keeps the last 60 minutes before the newest row (about 60 rows at one row per minute), and always the newest 50 for the technical table.
- **New data:** subscribe to `INSERT` events on the `readings` table.
- **Sessions (US-8):** the active session is the newest `sessions` row with an empty `ended_at`; readings are fetched with `created_at >= started_at`. Created once in the SQL Editor:

```sql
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
- **Realtime prerequisite:** the table must be added to the Realtime publication, once, in the SQL Editor: `alter publication supabase_realtime add table readings;`
- **Configuration:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are stored as environment variables in Cloudflare Pages, for Production and Preview. They are built into the page at build time, so changing one needs a new deployment. Pages builds with `npm run build`, framework preset None, output directory `out`, and `NODE_VERSION` 22.

Rows from Realtime and from the refetch fallback are merged by `id`, so no row is shown twice. The app refetches at once when the browser reports it is back online.

The rainfall columns are added once in the SQL Editor: `alter table readings add column rain_mm real, add column rain_mm_per_jam real;` The rain gauge is a DFRobot SEN0575 on I2C (SDA GPIO21, SCL GPIO22). The ESP32 sends the rain since its previous row and the intensity in mm per hour.

The lamp columns are added once in the SQL Editor: `alter table readings add column lampu_a text, add column lampu_b text;` Colours are computed on the device.

Example of one row as the ESP32 sends it. `s1_cm` is empty when the TF-Luna gives no reading, `lampu_b` is empty until S1 has been read once, and `rain_mm` and `rain_mm_per_jam` are empty when no gauge is fitted.

```json
{"s1_cm": 22.0, "s2_cm": 4.6, "s3_cm": 12.0, "lampu_a": "hijau", "lampu_b": "hijau", "rain_mm": 0.56, "rain_mm_per_jam": 33.6}
```

### Security and privacy

- The app uses only the anon or publishable key. The `service_role` key must never appear in the code or the browser.
- RLS is already on, with `select` and `insert` granted to the anon role. The app only reads `readings`; it writes only to `sessions` (insert to start, update to stop).
- The data holds water levels, rainfall, and lamp colours only, with no personal data.
- Because `insert` is open to anon, anyone holding the key can add fake rows. This risk is accepted for the exhibition and recorded in section 5. The same holds for starting and stopping sessions.

## 5. Risks and roadmap

### Phased rollout

The order below is the priority order. If time runs out, cut from the bottom row, not the top.

Status on 6 December 2026: the dates in this table are the plan made on 3 December. The code for MVP and Complete is in the repository; the tablet and hotspot tests have not been recorded here yet.

| Phase | When | Scope | Done when |
| --- | --- | --- | --- |
| MVP | Thursday, 3 December | Project created and hosted, Supabase connection, three lamps, three sensor values, data-stopped warning, simulation mode | US-1, US-2, US-5 (without the table), and US-6 pass on the tablet |
| Complete | Friday, 4 December | History chart, model drawing, rainfall card, `/tech`nical page | US-3, US-4, US-5, and US-7 pass |
| Test | Friday evening, 4 December | Tablet left running for 1 hour on the hotspot that will be used, then the hotspot turned off for 1 minute and back on | No manual reload, the connection recovers by itself |
| v1.1 | After the exhibition | Chart range choice (1 hour, 1 day), markers on the chart where a lamp changed colour | Not scheduled |
| v2.0 | Not scheduled | More than one device, data export, tighter write permission | Not scheduled |

### Risks

| Risk | Effect | Handling |
| --- | --- | --- |
| The device is not sending data at the exhibition. The TF-Luna test and the Supabase send test had not passed as of 3 December | Empty screen | Simulation mode (US-6) is built on day one, and the screen falls back to it by itself after 15 seconds without live data. As a second fallback, sample rows can be inserted through the SQL Editor |
| One person builds both the hardware and the app in the same two days | Neither is finished | MVP and simulation mode come first. If the hardware is late, the exhibition runs on simulation with its label visible |
| Five views and two pages in two days | Not everything gets finished | The priority order in the rollout table. The 3D model was the riskiest item, so it was replaced by the 2D drawing on 6 December 2026 |
| The tablet screen sleeps or the browser suspends the page | Blank screen in front of visitors | Set the tablet's screen timeout to never and keep it on the charger. The app also requests a screen wake lock where the browser supports it |
| Weak or dropped internet at the venue | No data arrives | Automatic reconnect and the data-stopped warning. The hotspot is tested at the venue before the event |
| The free Supabase project is paused after a period without use | The app fails to load data | Open the Supabase dashboard the day before and confirm the project is active |
| Realtime is not enabled for the `readings` table | The screen does not update by itself | Refetch every 30 seconds as the fallback |
| Fake rows from someone else because `insert` is open | Misleading display | Accepted for the exhibition. The key is not shared in a public repository |
| The `readings` table keeps growing | Initial load slows down | Initial load is capped at 300 rows |

One more risk came with the rain gauge, added on 3 December: it had not been bought yet and may not arrive before the exhibition. The `rain_mm` column therefore accepts empty values and the card shows a dash, so nothing else depends on the gauge.

## Decisions

All six open questions were closed on 3 December 2026.

| Question | Decision |
| --- | --- |
| What `s1_cm`, `s2_cm`, `s3_cm` hold | Water level in cm, not sensor distance. The ESP32 program converts before sending |
| Send interval | One row every minute (changed on 6 December 2026; was 5 seconds, and 2 before that). The data-stopped threshold is 180 seconds: three send intervals. Charts show the last hour |
| Maximum level for bars and charts | S1 85 cm, S2 8 cm, S3 15 cm |
| Tech stack | Approved as listed in section 4 |
| Model view | 2D side view only; the 3D model was dropped (6 December 2026) |
| Hosting | Cloudflare Pages with a static export, instead of Vercel (6 December 2026) |
| Tablet orientation | Landscape |
| On-screen language | English |

Added later on 3 December 2026: a tipping-bucket rain gauge feeds a Rainfall card with the total and the intensity. Since 7 December 2026 the device sends the rain of each minute and the intensity itself; the card sums the last 60 minutes.

### Still open

- [ ] Tablet model and screen resolution. The layout still assumes 1280 × 800.
- [ ] Millimetres per tip of the rain gauge that was bought. The firmware needs this number.
- [ ] Whether the rain gauge arrived in time for the exhibition.
- [ ] Who owns the Git repository and the Cloudflare Pages project.
- [ ] Rainfall intensity window: keep 60 seconds or widen to 5 minutes (see the known limit under US-7). With one row per minute, the 60-second window only compares two consecutive rows.
