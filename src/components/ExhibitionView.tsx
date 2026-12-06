"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { SENSORS } from "@/lib/config";
import { lampOf } from "@/lib/lamps";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { ModelView } from "./model/ModelView";
import { FallbackNotice, waitingText } from "./FallbackNotice";
import { InfoBand } from "./InfoBand";
import { Notice } from "./Notice";
import { SessionControl } from "./SessionControl";
import { RainCard } from "./RainCard";
import { StatusCard } from "./StatusCard";
import { StaleBanner } from "./StaleBanner";

export default function ExhibitionView() {
  const d = useDashboard();
  const latest = d.latest;

  let body: React.ReactNode;
  const waiting = waitingText(d.live.error, d.fallbackIn);
  if (!d.loaded) body = <Notice title="Connecting…" busy>{waiting || null}</Notice>;
  else if (!latest)
    body = (
      <Notice title={d.source === "live" ? "Waiting for first data" : "Starting simulation…"} busy>
        {d.source === "live" ? waiting || "The screen updates by itself when the device sends its first reading." : null}
      </Notice>
    );
  else
    body = (
      <>
        <div className="grid grid-cols-1 gap-4 min-[1000px]:grid-cols-3">
          {SENSORS.map((s) => (
            <StatusCard key={s.key} sensor={s} value={latest[s.key]} color={lampOf(latest, s.key)} stale={d.stale} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 min-[900px]:grid-cols-12">
          <ModelView
            className="h-[468px] min-[900px]:h-auto min-[900px]:min-h-[468px] min-[900px]:col-span-7"
            levels={{ s1: latest.s1_cm, s2: latest.s2_cm, s3: latest.s3_cm }}
            lamps={{ s1: lampOf(latest, "s1_cm"), s2: lampOf(latest, "s2_cm"), s3: lampOf(latest, "s3_cm") }}
          />
          <div className="flex flex-col gap-4 min-[900px]:col-span-5">
            <RainCard rain={d.rain} sinceSession={d.rainSinceSession} />
            <HistoryCharts rows={d.rows} now={d.chartNow} since={d.sessionSince} chartHeight={88} />
          </div>
        </div>
      </>
    );

  return (
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5">
      <Header
        subtitle="Horizontal infiltration pipe"
        latest={latest}
        now={d.now}
        mode={d.mode}
        onModeChange={d.setMode}
        source={d.source}
        session={<SessionControl live={d.live} now={d.now} />}
        link={{ href: "/tech", label: "Technical" }}
      />
      <FallbackNotice reason={d.fallbackReason} recoverable={d.live.configured && d.live.sessionState !== "none"} />
      {d.mode === "live" && d.live.sessionError && d.live.sessionState !== "unsupported" && (
        <InfoBand title="Session:" detail={d.live.sessionError} />
      )}
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}
      {body}
    </main>
  );
}
