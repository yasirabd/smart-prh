"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { POLL_INTERVAL_MS, TABLE_ROWS } from "@/lib/config";
import { formatAgo, formatClock, formatDateTime, formatValue } from "@/lib/format";
import type { ConnectionStatus } from "@/lib/types";
import { Card } from "./Card";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { FallbackNotice, waitingText } from "./FallbackNotice";
import { Notice } from "./Notice";
import { ScenarioMenu } from "./ScenarioMenu";
import { SessionControl } from "./SessionControl";
import { StaleBanner } from "./StaleBanner";

const STATUS_TEXT: Record<ConnectionStatus, { title: string; detail: string }> = {
  connecting: { title: "Connecting…", detail: "Opening the Realtime channel" },
  realtime: { title: "Live", detail: "Realtime connected, new rows arrive at once" },
  polling: {
    title: "Refetching",
    detail: `Realtime not connected, refetching every ${POLL_INTERVAL_MS / 1000} s`,
  },
  offline: { title: "Offline", detail: "No internet; reconnects by itself when it returns" },
  off: { title: "Live off", detail: "Simulation selected; Supabase is not used" },
  unconfigured: { title: "Not configured", detail: "Supabase environment variables are missing" },
};

const COLUMNS = [
  { key: "id", num: true },
  { key: "created_at", num: false },
  { key: "s1_cm", num: true },
  { key: "s2_cm", num: true },
  { key: "s3_cm", num: true },
  { key: "lampu_s1", num: false },
  { key: "lampu_s2", num: false },
  { key: "lampu_s3", num: false },
  { key: "rain_mm", num: true },
];

function supabaseHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "—";
  }
}

export default function TechView() {
  const d = useDashboard();
  const st = STATUS_TEXT[d.live.status];
  const sim = d.source === "simulation";
  const table = d.rows.slice(-TABLE_ROWS).reverse();

  return (
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5">
      <Header
        subtitle="Technical"
        latest={d.latest}
        now={d.now}
        mode={d.mode}
        onModeChange={d.setMode}
        source={d.source}
        scenario={<ScenarioMenu scenario={d.scenario} info={d.scenarioInfo} onChange={d.setScenario} />}
        session={<SessionControl live={d.live} now={d.now} />}
        link={{ href: "/", label: "Exhibition" }}
      />
      <FallbackNotice reason={d.fallbackReason} recoverable={d.live.configured && d.live.sessionState !== "none"} />
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-5">
        <Stat label="Live connection" value={st.title} detail={d.live.error ? `Error: ${d.live.error}` : st.detail} />
        <Stat
          label="Last data"
          value={d.lastTime === null ? "—" : formatClock(d.lastTime)}
          detail={
            d.lastTime === null
              ? "No rows yet"
              : `${new Date(d.lastTime).toLocaleDateString(undefined, { day: "2-digit", month: "short" })} · ${formatAgo(d.now - d.lastTime)}`
          }
        />
        <Stat label="Rows in memory" value={String(d.rows.length)} detail="Last 60 minutes" />
        <Stat
          label="Session"
          value={
            d.live.session
              ? `Since ${formatClock(Date.parse(d.live.session.started_at))}`
              : d.live.sessionState === "none"
                ? "None active"
                : "—"
          }
          detail={
            d.live.sessionError ??
            (d.live.sessionState === "active"
              ? "Only rows since the start are shown"
              : d.live.sessionState === "none"
                ? "Press Start session"
                : "Live is off or not configured")
          }
        />
        <Stat
          label="Showing"
          value={sim ? "Simulation" : "Live data"}
          detail={sim ? "Generated every 5 s" : `${supabaseHost()} · table readings`}
        />
      </div>

      {!d.loaded ? (
        <Notice title="Connecting…" busy>{waitingText(d.live.error, d.fallbackIn) || null}</Notice>
      ) : !d.latest ? (
        <Notice title={sim ? "Starting simulation…" : "Waiting for first data"} busy>
          {sim ? null : waitingText(d.live.error, d.fallbackIn) || null}
        </Notice>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 min-[1100px]:grid-cols-12">
          <Card label={`Last ${TABLE_ROWS} rows`} className="min-w-0 !p-0 min-[1100px]:col-span-7">
            <h2 className="px-6 pt-5 pb-3 text-title-3 font-semibold">
              Last {TABLE_ROWS} rows{sim && <span className="font-normal text-muted"> · simulation</span>}
            </h2>
            <div className="max-h-[640px] overflow-auto px-2 pb-2">
              <table className="w-full text-left text-subhead">
                <thead className="sticky top-0 bg-card text-footnote text-muted">
                  <tr>
                    {COLUMNS.map((c) => (
                      <th key={c.key} className={`px-3 py-2 font-semibold whitespace-nowrap ${c.num ? "text-right" : ""}`}>
                        {c.key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.id} className="odd:bg-track/40 [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg">
                      <td className="px-3 py-1.5 text-right text-muted">{r.id}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{formatDateTime(Date.parse(r.created_at))}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s1_cm)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s2_cm)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s3_cm)}</td>
                      <td className="px-3 py-1.5">{r.lampu_s1 ?? "—"}</td>
                      <td className="px-3 py-1.5">{r.lampu_s2 ?? "—"}</td>
                      <td className="px-3 py-1.5">{r.lampu_s3 ?? "—"}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.rain_mm, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="min-w-0 min-[1100px]:col-span-5">
            <HistoryCharts rows={d.rows} now={d.chartNow} since={d.sessionSince} chartHeight={140} />
          </div>
        </div>
      )}
    </main>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card label={label}>
      <p className="text-subhead text-muted">{label}</p>
      <p className="mt-1 truncate text-title-1 font-semibold">{value}</p>
      <p className="mt-1 text-subhead text-muted">{detail}</p>
    </Card>
  );
}
