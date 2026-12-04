# Smart-PRH Dashboard PRD

Dec 3, 2026 · @Yasir

## 1. Executive summary

The dashboard must be ready on a tablet by Saturday, 5 December 2026. Because time is short, this PRD puts the five requested views (lamps, sensor values, rainfall, history charts, 3D model) in a strict priority order (see section 5).

**Problem.** The ESP32 on the Smart-PRH model sends readings from three sensors to Supabase, but no screen shows them yet. Exhibition visitors cannot see whether water is entering and infiltrating properly, and the team cannot check whether data is actually arriving.

**Solution.** A web app that reads the `readings` table in Supabase and shows lamps A and B, the three sensor values, rainfall, a history chart, and a 3D model. It has two pages: an exhibition view for visitors and judges, and a technical view for the team.

**Success criteria**

| Measure | Target |
| --- | --- |
| Delay from a new row landing in Supabase to the lamp colour changing on screen | 3 seconds at most |
| Readability of the exhibition view | sensor values at least 56 px tall, lamp colour names at least 40 px, lamp diameter at least 160 px on a 1280 × 800 screen, so they read from 2 metres |
| Endurance | runs for 8 hours without a manual reload |
| Recovery after an internet drop | reconnects by itself within 10 seconds of the internet returning |
| Honest data | a "data stopped" warning appears when no new row has arrived for more than 20 seconds |

The 3-second delay is checked by comparing a row's `created_at` with the tablet clock at the moment the lamp changes.

## 2. User experience and functionality

### Personas

- **Exhibition visitors and judges.** Non-specialists standing 1–2 metres from the tablet for less than a minute. They need to see at once whether water is entering and whether it is infiltrating.
- **Smart-PRH team members.** They set up and look after the model. They need to know whether the ESP32 is still sending data and what each sensor's raw value is.

### Pages

| Path | For | Contents |
| --- | --- | --- |
| `/` | Visitors and judges | Lamps A and B, three sensor values, rainfall card, 3D model, history chart |
| `/tech`nical | Team | Connection status, time of last data, table of the last 50 rows, history chart |

Both pages are laid out for a tablet in landscape. On `/`, the two lamps, the three sensor cards, and the rainfall card fit on one screen without scrolling at 1280 × 800 (assumed, since the tablet model is not yet known); the 3D model and charts sit beside or below them. All on-screen text is in English.

### Visual design

The look is clean and minimal, in the spirit of Apple's Human Interface Guidelines: a lot of empty space, large type, and very few colours.

- **Type:** the system font stack, so the page uses San Francisco on Apple devices and Roboto on Android. Two weights only, regular and semibold.
- **Colour:** neutral background and cards, plus one accent colour. Green, yellow, and red are used only for the lamps.
- **Cards:** corner radius 20 px, no heavy borders, spacing on an 8 px grid.
- **Themes:** light and dark, following the tablet's setting.
- **Contrast:** all text at least 4.5:1 against its background.
- **Motion:** transitions last 200–300 ms and are switched off when the device asks for reduced motion.

### User stories and acceptance criteria

**US-1. As a visitor, I want to see lamp A and lamp B so that I know the current state of inflow and infiltration.**

- Two lamps sit side by side, titled "Inflow" and "Infiltration".
- Colours follow the `lampu_a` and `lampu_b` columns of the newest row: green, yellow, or red (stored as `hijau`, `kuning`, `merah`).
- Under each lamp, one sentence says what the colour means, for example "Inlet pipe is blocked".
- Colour is not the only signal: the colour name is also written as text.
- Any value outside those three colours is shown grey with the text "No data yet".

The sentence under each lamp comes from this table, because the database stores only the colour:

| Lamp | `hijau` (green) | `kuning` (yellow) | `merah` (red) |
| --- | --- | --- | --- |
| A · Inflow | Inflow is normal | Inlet pipe is partly blocked | Inlet pipe is blocked |
| B · Infiltration | Water is infiltrating well | Infiltration is slowing | Infiltration is poor or the pipe is full |

While the data-stopped warning is active, both lamps are dimmed to 40% opacity and labelled "Last known", so a stale colour is never shown as current.

**US-2. As a visitor, I want to see the water level at three points so that I understand where the lamp colours come from.**

- Three cards: S1 infiltration pipe, S2 inlet pipe, S3 gutter.
- Each card shows the value in cm with one decimal place and a fill bar.
- An empty value (`null`) is shown as a dash, not 0.

**US-3. As a visitor, I want to see an animation of the model so that I can match the screen to the model in front of me.**

- A 3D scene built with Three.js shows the gutter, inlet pipe, infiltration pipe, and perforated pipe in their real proportions.
- The water level in the gutter, inlet pipe, and infiltration pipe follows `s3_cm`, `s2_cm`, and `s1_cm`.
- The scene rotates slowly by itself, except when the device asks for reduced motion, and a visitor can drag to turn it. It returns to the default angle after 10 seconds without touch.
- The scene holds at least 30 frames per second on the exhibition tablet.
- If WebGL is unavailable or the frame rate stays under 20 for 5 seconds, the page switches to a flat 2D drawing with the same three water levels.
- Level changes are animated over 0.5 seconds, and not animated when the device asks for reduced motion.

**US-4. As a visitor or team member, I want to see a history chart so that I know whether the water is rising or falling.**

- Three small line charts, one per sensor, covering the last 10 minutes.
- Each chart has its own vertical axis from 0 to that sensor's maximum: 140 cm for S1, 12 cm for S2, 25 cm for S3. On one shared axis, S2 would be a flat line.
- Horizontal axis in hours:minutes, in the tablet's local time.
- New points are added without reloading the page.
- Points older than 10 minutes are dropped from memory, so the page does not grow over an 8-hour run.

**US-5. As a team member, I want to know whether data is still flowing so that I can fix the device quickly.**

- Both pages show the time of the last data, for example "4 seconds ago".
- When no new row has arrived for more than 20 seconds, a warning band appears: "Data stopped at hh:mm:ss".
- The `/tech`nical page shows the connection status and a table of the last 50 rows with every column.

All times are shown in the tablet's local time.

If the table has no rows yet, both pages show "Waiting for first data" instead of empty cards.

**US-6. As a team member, I want a demo mode so that the screen can still be shown if the device is not ready.**

- The path `/?demo=1` shows generated data that changes every 5 seconds without touching Supabase.
- While demo mode is on, the text "Demo mode" is always visible on screen.

**US-7. As a visitor, I want to see how much rain has fallen so that I can relate the water levels to the rain.**

- A card titled "Rainfall" shows two numbers.
- **Total:** the `rain_mm` value of the newest row, in mm with one decimal place. It counts from the moment the device was switched on.
- **Intensity:** in mm per hour, computed by the dashboard as the rise in `rain_mm` over the last 60 seconds, multiplied by 60.
- If `rain_mm` is lower than in the previous row, the device has restarted. Intensity then shows a dash until 60 seconds of new data exist.
- An empty `rain_mm` is shown as a dash, so the page still works if the rain gauge is not installed.
- Demo mode generates rainfall values too.

Known limit: intensity moves in steps of one tip. With a gauge of about 0.66 mm per tip, one tip inside the 60-second window equals about 40 mm per hour, so the figure jumps between 0, 40, and 80. A 5-minute window would cut the step to about 8 mm per hour, at the cost of reacting more slowly.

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
4. If Realtime fails to connect, the web app falls back to refetching every 2 seconds.

All data reads happen in the browser. There is no extra server beyond page hosting.

### Tech stack (approved)

| Part | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js with TypeScript | The chosen form is a framework web app; Next.js deploys to Vercel with no server setup |
| Styling | Tailwind CSS | Quick for two pages |
| Data | `@supabase/supabase-js` | Official client, supports Realtime |
| Chart | Recharts | A line chart takes little code |
| Model animation | Three.js through React Three Fiber, with a 2D SVG fallback | 3D model of the pipes that visitors can turn; the fallback covers tablets without WebGL |
| Hosting | Vercel | Free and linked to a Git repository |

### Supabase integration

The `readings` table is already defined in the assembly guide:

| Column | Type | Contents |
| --- | --- | --- |
| `id` | bigint | Sequence number |
| `created_at` | timestamptz | Time the row was created |
| `s1_cm` | real | Infiltration pipe |
| `s2_cm` | real | Inlet pipe |
| `s3_cm` | real | Gutter |
| `lampu_a` | text | `hijau`, `kuning`, or `merah` |
| `lampu_b` | text | `hijau`, `kuning`, or `merah` |
| `rain_mm` | real | Total rainfall since the device was switched on, in mm. New column |

- **Initial load:** the rows of the last 10 minutes (about 120 at one row every 5 seconds, capped at 300), ordered by `created_at` descending.
- **New data:** subscribe to `INSERT` events on the `readings` table.
- **Realtime prerequisite:** the table must be added to the Realtime publication, once, in the SQL Editor: `alter publication supabase_realtime add table readings;`
- **Configuration:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are stored as environment variables in Vercel.

Rows from Realtime and from the refetch fallback are merged by `id`, so no row is shown twice. The app refetches at once when the browser reports it is back online.

The rainfall column is added once in the SQL Editor: `alter table readings add column rain_mm real;` The rain gauge is a tipping bucket on GPIO27. The ESP32 multiplies the tip count by the gauge's millimetres per tip, a figure printed in the seller's listing, and sends the total.

Example of one row as the ESP32 sends it. `lampu_b` may be empty before the first infiltration measurement, and `rain_mm` is empty when no gauge is fitted.

```json
{"s1_cm": 52.0, "s2_cm": 9.5, "s3_cm": 20.0, "lampu_a": "hijau", "lampu_b": "hijau", "rain_mm": 3.3}
```

### Security and privacy

- The app uses only the anon or publishable key. The `service_role` key must never appear in the code or the browser.
- RLS is already on, with `select` and `insert` granted to the anon role. This app only reads.
- The data holds water levels, rainfall, and lamp colours only, with no personal data.
- Because `insert` is open to anon, anyone holding the key can add fake rows. This risk is accepted for the exhibition and recorded in section 5.

## 5. Risks and roadmap

### Phased rollout

The order below is the priority order. If time runs out, cut from the bottom row, not the top.

Status on 5 December 2026: the dates in this table are the plan made on 3 December. Which phases were actually finished has not been recorded here yet.

| Phase | When | Scope | Done when |
| --- | --- | --- | --- |
| MVP | Thursday, 3 December | Project created and hosted, Supabase connection, lamps A and B, three sensor values, data-stopped warning, demo mode | US-1, US-2, US-5 (without the table), and US-6 pass on the tablet |
| Complete | Friday, 4 December | History chart, 3D model, rainfall card, `/tech`nical page | US-3, US-4, US-5, and US-7 pass |
| Test | Friday evening, 4 December | Tablet left running for 1 hour on the hotspot that will be used, then the hotspot turned off for 1 minute and back on | No manual reload, the connection recovers by itself |
| v1.1 | After the exhibition | Chart range choice (10 minutes, 1 hour, 1 day), markers on the chart where a lamp changed colour | Not scheduled |
| v2.0 | Not scheduled | More than one device, data export, tighter write permission | Not scheduled |

### Risks

| Risk | Effect | Handling |
| --- | --- | --- |
| The device is not sending data at the exhibition. The TF-Luna test and the Supabase send test had not passed as of 3 December | Empty screen | Demo mode (US-6) is built on day one. As a second fallback, sample rows can be inserted through the SQL Editor |
| One person builds both the hardware and the app in the same two days | Neither is finished | MVP and demo mode come first. If the hardware is late, the exhibition runs on demo mode with its label visible |
| Five views and two pages in two days | Not everything gets finished | The priority order in the rollout table. The 3D model is the riskiest item, so it stays simple: plain pipe shapes and three water levels, no splashes or flow. If it is not stable by Friday noon, ship the 2D fallback |
| The tablet screen sleeps or the browser suspends the page | Blank screen in front of visitors | Set the tablet's screen timeout to never and keep it on the charger. The app also requests a screen wake lock where the browser supports it |
| Weak or dropped internet at the venue | No data arrives | Automatic reconnect and the data-stopped warning. The hotspot is tested at the venue before the event |
| The free Supabase project is paused after a period without use | The app fails to load data | Open the Supabase dashboard the day before and confirm the project is active |
| Realtime is not enabled for the `readings` table | The screen does not update by itself | Refetch every 2 seconds as the fallback |
| Fake rows from someone else because `insert` is open | Misleading display | Accepted for the exhibition. The key is not shared in a public repository |
| The `readings` table keeps growing | Initial load slows down | Initial load is capped at 300 rows |

One more risk came with the rain gauge, added on 3 December: it had not been bought yet and may not arrive before the exhibition. The `rain_mm` column therefore accepts empty values and the card shows a dash, so nothing else depends on the gauge.

## Decisions

All six open questions were closed on 3 December 2026.

| Question | Decision |
| --- | --- |
| What `s1_cm`, `s2_cm`, `s3_cm` hold | Water level in cm, not sensor distance. The ESP32 program converts before sending |
| Send interval | One row every 5 seconds (changed on 5 December 2026, was 2). The data-stopped threshold is 20 seconds, which is four missed rows |
| Maximum level for bars and animation | S1 140 cm, S2 12 cm, S3 25 cm |
| Tech stack | Approved as listed in section 4 |
| Tablet orientation | Landscape |
| On-screen language | English |

Added later on 3 December 2026: a tipping-bucket rain gauge feeds a Rainfall card with the total since switch-on and the intensity over the last minute.

### Still open

- [ ] Tablet model and screen resolution. The layout still assumes 1280 × 800.
- [ ] Millimetres per tip of the rain gauge that was bought. The firmware needs this number.
- [ ] Whether the rain gauge arrived in time for the exhibition.
- [ ] Who owns the Git repository and the Vercel project.
- [ ] Rainfall intensity window: keep 60 seconds or widen to 5 minutes (see the known limit under US-7).
