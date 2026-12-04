"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Card } from "../Card";
import type { Levels } from "./dimensions";
import { Model2D } from "./Model2D";

const Model3D = dynamic(() => import("./Model3D"), {
  ssr: false,
  loading: () => null,
});

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ModelView({ levels, className = "" }: { levels: Levels; className?: string }) {
  const reducedMotion = useReducedMotion();
  const [use3D, setUse3D] = useState(
    () =>
      typeof document !== "undefined" &&
      new URLSearchParams(window.location.search).get("model") !== "2d" &&
      hasWebGL(),
  );
  const fallback = useCallback(() => setUse3D(false), []);

  return (
    <Card label="Model" className={`flex flex-col ${className}`}>
      <div className="flex items-baseline justify-between">
        <h3 className="text-[20px] font-semibold">Live model</h3>
        <p className="text-[15px] text-muted">{use3D ? "Drag to turn" : "Side view"}</p>
      </div>
      <div className="relative mt-2 min-h-0 flex-1 touch-none">
        {use3D ? (
          <Boundary onError={fallback}>
            <Model3D levels={levels} reducedMotion={reducedMotion} onFail={fallback} />
          </Boundary>
        ) : (
          <div className="absolute inset-0">
            <Model2D levels={levels} />
          </div>
        )}
      </div>
    </Card>
  );
}
