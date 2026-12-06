"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { useMinWidth } from "@/hooks/useMinWidth";
import { SENSORS } from "@/lib/config";
import { lampOf } from "@/lib/lamps";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { ModelView } from "./model/ModelView";
import { FallbackNotice, waitingText } from "./FallbackNotice";
import { InfoBand } from "./InfoBand";
import { Notice } from "./Notice";
import { SessionControl } from "./SessionControl";
import { RainFigures } from "./RainCard";
import { ScenarioMenu } from "./ScenarioMenu";
import { StatusCard } from "./StatusCard";
import { StaleBanner } from "./StaleBanner";

export default function ExhibitionView() {
  const d = useDashboard();
  const latest = d.latest;
  const wide = useMinWidth(1000);

  let body: React.ReactNode;
  const waiting = waitingText(d.live.error, d.fallbackIn);
  if (!d.loaded) body = <Notice title="Connecting…" busy>{waiting || null}</Notice>;
  else if (!latest)
    body = (
      <Notice title={d.source === "live" ? "Waiting for first data" : "Starting simulation…"} busy>
        {d.source === "live" ? waiting || "The screen updates by itself when the device sends its first reading." : null}
      </Notice>
    );
  else {
    const sim = d.source === "simulation";
    const info = d.scenarioInfo;
    body = (
      <>
        <div className="grid shrink-0 grid-cols-1 gap-4 min-[1000px]:grid-cols-3">
          {SENSORS.map((s) => (
            <StatusCard key={s.key} sensor={s} value={latest[s.key]} color={lampOf(latest, s.key)} stale={d.stale} />
          ))}
        </div>
        {/* On landscape screens this row takes the rest of the height. */}
        <div className="grid grid-cols-1 gap-4 min-[1000px]:min-h-0 min-[1000px]:flex-1 min-[1000px]:grid-cols-12">
          <ModelView
            className="h-[440px] min-[1000px]:col-span-7 min-[1000px]:h-auto min-[1000px]:min-h-0"
            title={sim ? "Model" : "Live model"}
            caption={
              sim ? (
                <>
                  <span className="font-semibold text-fg">Simulation · {info.phase ?? info.label}.</span> {info.text}
                </>
              ) : undefined
            }
            aside={<RainFigures rain={d.rain} sinceSession={d.rainSinceSession} />}
            levels={{ s1: latest.s1_cm, s2: latest.s2_cm, s3: latest.s3_cm }}
            lamps={{ s1: lampOf(latest, "s1_cm"), s2: lampOf(latest, "s2_cm"), s3: lampOf(latest, "s3_cm") }}
          />
          <HistoryCharts
            className="min-[1000px]:col-span-5 min-[1000px]:min-h-0"
            rows={d.rows}
            now={d.chartNow}
            since={d.sessionSince}
            chartHeight={88}
            fill={wide}
          />
        </div>
      </>
    );
  }

  return (
    // Landscape screens (1000 px and wider) fit everything in one screen
    // height; narrower ones scroll.
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5 min-[1000px]:h-dvh min-[1000px]:min-h-[620px]">
      <Header
        subtitle="Horizontal infiltration pipe"
        latest={latest}
        now={d.now}
        mode={d.mode}
        onModeChange={d.setMode}
        source={d.source}
        scenario={<ScenarioMenu scenario={d.scenario} info={d.scenarioInfo} onChange={d.setScenario} />}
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
