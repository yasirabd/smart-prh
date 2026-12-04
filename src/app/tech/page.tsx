"use client";

import dynamic from "next/dynamic";

const TechView = dynamic(() => import("@/components/TechView"), { ssr: false });

export default function Page() {
  return <TechView />;
}
