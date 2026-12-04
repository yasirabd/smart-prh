"use client";

import dynamic from "next/dynamic";

// Client-only: the dashboard depends on the browser clock, URL and WebGL.
const ExhibitionView = dynamic(() => import("@/components/ExhibitionView"), { ssr: false });

export default function Page() {
  return <ExhibitionView />;
}
