"use client";

import { Aurora, GradientText } from "glowyx-ui";
import { PauseButton, usePaused } from "./page-motion";

export function Hero() {
  const paused = usePaused();
  return (
    <section className="relative isolate grid min-h-64 w-full place-content-center justify-items-center gap-4 p-6">
      <Aurora paused={paused} />
      <p className="text-center font-bold text-3xl tracking-tight">
        Still, <GradientText paused={paused}>when you say so</GradientText>
      </p>
      <PauseButton />
    </section>
  );
}
