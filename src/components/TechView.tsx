"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { useLocale } from "@/hooks/useLocale";
import { TABLE_ROWS } from "@/lib/config";
import { formatClock, formatDateTime, formatValue } from "@/lib/format";
import { Card } from "./Card";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { FallbackNotice, waitingText } from "./FallbackNotice";
import { Notice } from "./Notice";
import { ScenarioMenu } from "./ScenarioMenu";
import { SessionControl } from "./SessionControl";
import { StaleBanner } from "./StaleBanner";

const COLUMNS = [
  { key: "id", num: true },
  { key: "created_at", num: false },
  { key: "s1_cm", num: true },
  { key: "s2_cm", num: true },
  { key: "s3_cm", num: true },
  { key: "lampu_a", num: false },
  { key: "lampu_b", num: false },
  { key: "rain_mm", num: true },
  { key: "rain_mm_per_jam", num: true },
];

function supabaseHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "—";
  }
}

export default function TechView() {
  const { t } = useLocale();
  const d = useDashboard();
  const st = t.tech.status[d.live.status];
  const sim = d.source === "simulation";
  const noSession = d.live.sessionState === "none";
  const table = d.rows.slice(-TABLE_ROWS).reverse();

  return (
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5 short:p-4">
      <Header
        subtitle={t.subtitle.tech}
        latest={d.latest}
        now={d.now}
        onModeChange={d.setMode}
        source={d.source}
        scenario={<ScenarioMenu scenario={d.scenario} info={d.scenarioInfo} onChange={d.setScenario} />}
        session={<SessionControl live={d.live} now={d.now} />}
        link={{ href: "/", label: t.link.exhibition }}
      />
      <FallbackNotice reason={d.fallbackReason} recoverable={d.live.configured && d.live.sessionState !== "none"} />
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-5">
        <Stat label={t.tech.connection} value={st.title} detail={d.live.error ? t.tech.error(d.live.error) : st.detail} />
        <Stat
          label={t.lastData}
          value={d.lastTime === null ? "—" : formatClock(d.lastTime)}
          detail={
            d.lastTime === null
              ? t.tech.noRowsYet
              : `${new Date(d.lastTime).toLocaleDateString(t.tag, { day: "2-digit", month: "short" })} · ${t.ago(d.now - d.lastTime)}`
          }
        />
        <Stat label={t.tech.rowsInMemory} value={String(d.rows.length)} detail={t.tech.last60} />
        <Stat
          label={t.session.name}
          value={
            d.live.session
              ? t.tech.since(formatClock(Date.parse(d.live.session.started_at)))
              : d.live.sessionState === "none"
                ? t.tech.noneActive
                : "—"
          }
          detail={
            d.live.sessionError ??
            (d.live.sessionState === "active"
              ? t.tech.onlySinceStart
              : d.live.sessionState === "none"
                ? t.tech.pressStart
                : t.tech.liveOff)
          }
        />
        <Stat
          label={t.tech.showing}
          value={sim ? t.mode.simulation : t.tech.liveData}
          detail={sim ? t.tech.generated : `${supabaseHost()} · ${t.tech.table}`}
        />
      </div>

      {!d.loaded ? (
        <Notice title={t.notice.connecting} busy>{waitingText(t, d.live.error, d.fallbackIn, noSession) || null}</Notice>
      ) : !d.latest ? (
        <Notice title={sim ? t.notice.startingSimulation : noSession ? t.notice.noSession : t.notice.waitingFirst} busy={sim || !noSession}>
          {sim ? null : waitingText(t, d.live.error, d.fallbackIn, noSession) || null}
        </Notice>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 min-[1100px]:grid-cols-12">
          <Card label={t.tech.lastRows(TABLE_ROWS)} className="min-w-0 !p-0 min-[1100px]:col-span-7">
            <h2 className="px-6 pt-5 pb-3 text-title-3 font-semibold">
              {t.tech.lastRows(TABLE_ROWS)}{sim && <span className="font-normal text-muted"> · {t.tech.simulation}</span>}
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
                      <td className="px-3 py-1.5 whitespace-nowrap">{formatDateTime(Date.parse(r.created_at), t.tag)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s1_cm)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s2_cm)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.s3_cm)}</td>
                      <td className="px-3 py-1.5">{r.lampu_a ?? "—"}</td>
                      <td className="px-3 py-1.5">{r.lampu_b ?? "—"}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.rain_mm, 2)}</td>
                      <td className="px-3 py-1.5 text-right">{formatValue(r.rain_mm_per_jam)}</td>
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
