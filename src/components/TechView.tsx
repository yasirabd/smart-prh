"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { POLL_INTERVAL_MS, TABLE_ROWS } from "@/lib/config";
import { formatAgo, formatDateTime, formatValue } from "@/lib/format";
import type { ConnectionStatus } from "@/lib/types";
import { Card } from "./Card";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { NotConfigured, Notice } from "./Notice";
import { StaleBanner } from "./StaleBanner";

const STATUS_TEXT: Record<ConnectionStatus, { title: string; detail: string }> = {
  connecting: { title: "Connecting…", detail: "Opening the Realtime channel" },
  realtime: { title: "Live", detail: "Realtime connected, new rows arrive at once" },
  polling: {
    title: "Refetching",
    detail: `Realtime not connected, refetching every ${POLL_INTERVAL_MS / 1000} s`,
  },
  offline: { title: "Offline", detail: "No internet; reconnects by itself when it returns" },
  demo: { title: "Demo mode", detail: "Generated data, Supabase is not used" },
  unconfigured: { title: "Not configured", detail: "Supabase environment variables are missing" },
};

function supabaseHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "—";
  }
}

export default function TechView() {
  const d = useDashboard();
  const st = STATUS_TEXT[d.status];
  const table = d.rows.slice(-TABLE_ROWS).reverse();

  return (
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5">
      <Header subtitle="Technical" latest={d.latest} now={d.now} demo={d.demo} link={{ href: "/", label: "Exhibition" }} />
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}

      <div className="grid grid-cols-4 gap-4">
        <Stat label="Connection" value={st.title} detail={st.detail} />
        <Stat
          label="Last data"
          value={d.lastTime === null ? "—" : formatDateTime(d.lastTime)}
          detail={d.lastTime === null ? "No rows yet" : formatAgo(d.now - d.lastTime)}
        />
        <Stat label="Rows in memory" value={String(d.rows.length)} detail="Last 10 minutes, max 300" />
        <Stat
          label="Source"
          value={d.demo ? "Demo generator" : supabaseHost()}
          detail={d.error ? `Error: ${d.error}` : "table readings"}
        />
      </div>

      {d.status === "unconfigured" ? (
        <NotConfigured />
      ) : !d.loaded ? (
        <Notice title="Connecting…" />
      ) : !d.latest ? (
        <Notice title="Waiting for first data">{d.error ? `Could not load data: ${d.error}` : null}</Notice>
      ) : (
        <div className="grid grid-cols-12 items-start gap-4">
          <Card label={`Last ${TABLE_ROWS} rows`} className="col-span-7 !p-0">
            <h2 className="px-6 pt-5 pb-3 text-[20px] font-semibold">Last {TABLE_ROWS} rows</h2>
            <div className="max-h-[640px] overflow-auto px-2 pb-2">
              <table className="w-full text-left text-[15px]">
                <thead className="sticky top-0 bg-card text-muted">
                  <tr>
                    {["id", "created_at", "s1_cm", "s2_cm", "s3_cm", "lampu_a", "lampu_b", "rain_mm"].map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <td className="px-3 py-1.5">{r.id}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{formatDateTime(Date.parse(r.created_at))}</td>
                      <td className="px-3 py-1.5">{formatValue(r.s1_cm)}</td>
                      <td className="px-3 py-1.5">{formatValue(r.s2_cm)}</td>
                      <td className="px-3 py-1.5">{formatValue(r.s3_cm)}</td>
                      <td className="px-3 py-1.5">{r.lampu_a ?? "—"}</td>
                      <td className="px-3 py-1.5">{r.lampu_b ?? "—"}</td>
                      <td className="px-3 py-1.5">{formatValue(r.rain_mm, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="col-span-5">
            <HistoryCharts rows={d.rows} now={d.chartNow} chartHeight={140} />
          </div>
        </div>
      )}
    </main>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card label={label}>
      <p className="text-[15px] text-muted">{label}</p>
      <p className="mt-1 truncate text-[28px] font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-[15px] text-muted">{detail}</p>
    </Card>
  );
}
