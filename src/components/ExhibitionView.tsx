"use client";

import { useDashboard } from "@/hooks/useDashboard";
import { SENSORS } from "@/lib/config";
import { Header } from "./Header";
import { HistoryCharts } from "./HistoryCharts";
import { Lamp } from "./Lamp";
import { ModelView } from "./model/ModelView";
import { NotConfigured, Notice } from "./Notice";
import { RainCard } from "./RainCard";
import { SensorCard } from "./SensorCard";
import { StaleBanner } from "./StaleBanner";

export default function ExhibitionView() {
  const d = useDashboard();
  const latest = d.latest;

  let body: React.ReactNode;
  if (d.status === "unconfigured") body = <NotConfigured />;
  else if (!d.loaded) body = <Notice title="Connecting…" />;
  else if (!latest)
    body = (
      <Notice title="Waiting for first data">
        {d.error ? `Could not load data: ${d.error}` : "The screen updates by itself when the device sends its first reading."}
      </Notice>
    );
  else
    body = (
      <>
        <div className="grid grid-cols-2 gap-4">
          <Lamp id="a" value={latest.lampu_a} stale={d.stale} />
          <Lamp id="b" value={latest.lampu_b} stale={d.stale} />
        </div>
        <div className="grid grid-cols-4 gap-4">
          {SENSORS.map((s) => (
            <SensorCard key={s.key} sensor={s} value={latest[s.key]} />
          ))}
          <RainCard rain={d.rain} />
        </div>
        <div className="grid grid-cols-12 gap-4">
          <ModelView
            className="col-span-7 h-[468px]"
            levels={{ s1: latest.s1_cm, s2: latest.s2_cm, s3: latest.s3_cm }}
          />
          <div className="col-span-5">
            <HistoryCharts rows={d.rows} now={d.chartNow} />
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
        demo={d.demo}
        link={{ href: "/tech", label: "Technical" }}
      />
      {d.stale && d.lastTime !== null && <StaleBanner since={d.lastTime} />}
      {body}
    </main>
  );
}
