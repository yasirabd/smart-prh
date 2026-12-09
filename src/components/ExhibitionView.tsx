"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { useLocale } from "@/hooks/useLocale";

import { useMinWidth } from "@/hooks/useMinWidth";
import { DEMO_INTERVAL_MS, SENSORS } from "@/lib/config";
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
  const { t } = useLocale();
  const d = useDashboard();
  const latest = d.latest;
  const wide = useMinWidth(1000);

  let body: React.ReactNode;
  const noSession = d.live.sessionState === "none";
  const waiting = waitingText(t, d.live.error, d.fallbackIn, noSession);
  if (!d.loaded) body = <Notice title={t.notice.connecting} busy>{waiting || null}</Notice>;
  else if (!latest)
    body = (
      <Notice title={d.source !== "live" ? t.notice.startingSimulation : noSession ? t.notice.noSession : t.notice.waitingFirst} busy={!(d.source === "live" && noSession)}>
        {d.source === "live" ? waiting || t.notice.firstHint : null}
      </Notice>
    );
  else {
    const sim = d.source === "simulation";
    const playing = t.scenario[d.scenarioInfo.phase ?? d.scenarioInfo.id];
    body = (
      <>
        <div className="grid shrink-0 grid-cols-1 gap-4 min-[1000px]:grid-cols-3 short:gap-3">
          {SENSORS.map((s, i) => (
            <StatusCard key={s.key} sensor={s} value={latest[s.key]} color={lampOf(latest, s.key)} stale={d.stale} delay={i * 60} />
          ))}
        </div>
        {/* On landscape screens this row takes the rest of the height. */}
        <div className="grid grid-cols-1 gap-4 min-[1000px]:min-h-0 min-[1000px]:flex-1 min-[1000px]:grid-cols-12 short:gap-3">
          <ModelView
            className="rise h-[440px] [animation-delay:180ms] min-[1000px]:col-span-7 min-[1000px]:h-auto min-[1000px]:min-h-0"
            title={sim ? t.model.title : t.model.live}
            caption={
              sim ? (
                <>
                  <span key={playing.label} className="swap-in inline-block">
                    <span className="font-semibold text-fg">{t.model.simulation} · {playing.label}.</span> {t.model.every(DEMO_INTERVAL_MS / 1000)}{" "}
                    {playing.text}
                  </span>
                </>
              ) : undefined
            }
            aside={<RainFigures rain={d.rain} sinceSim={sim} />}
            levels={{ s1: latest.s1_cm, s2: latest.s2_cm, s3: latest.s3_cm }}
            lamps={{ s1: lampOf(latest, "s1_cm"), s2: lampOf(latest, "s2_cm"), s3: lampOf(latest, "s3_cm") }}
          />
          <HistoryCharts
            className="rise [animation-delay:240ms] min-[1000px]:col-span-5 min-[1000px]:min-h-0"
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
    // height, tightened at 720 px of height and less; narrower ones scroll.
    <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-5 min-[1000px]:h-dvh min-[1000px]:min-h-[520px] short:gap-3 short:p-4">
      <Header
        subtitle={t.subtitle.exhibition}
        latest={latest}
        now={d.now}
        onModeChange={d.setMode}
        source={d.source}
        scenario={<ScenarioMenu scenario={d.scenario} info={d.scenarioInfo} onChange={d.setScenario} />}
        session={<SessionControl live={d.live} now={d.now} />}
        link={{ href: "/tech", label: t.link.tech }}
      />
      <FallbackNotice reason={d.fallbackReason} recoverable={d.live.configured && d.live.sessionState !== "none"} />
      {d.mode === "live" && d.live.sessionError && d.live.sessionState !== "unsupported" && (
        <InfoBand title={t.session.band} detail={d.live.sessionError} />
      )}
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}
      {body}
    </main>
  );
}
