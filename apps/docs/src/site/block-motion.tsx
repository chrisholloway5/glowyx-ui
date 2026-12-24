"use client";

import { MotionScopeContext, type MotionScopeValue } from "glowyx-ui";
import { type ReactNode, useEffect, useMemo } from "react";
import { setMotionPaused, useMotionPaused } from "./motion";

/** Those that would go on for ever. One that ends by itself may bring something into view, so it goes on. */
const endless = () =>
  document
    .getAnimations()
    .filter(({ effect }) => effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY);

/**
 * Lets a template stand still while motion is paused on this site. Effects learn it from the scope,
 * and what the stylesheet moves without end is stopped here. In a frame the head script hears of the
 * pause of the page around it (site/theme-script.tsx).
 */
export function TemplateMotion({ children }: { children: ReactNode }) {
  const paused = useMotionPaused();
  const scope = useMemo<MotionScopeValue>(() => ({ paused, setPaused: setMotionPaused }), [paused]);
  useEffect(() => {
    if (!paused) return;
    const held = new Set<Animation>();
    const hold = () => {
      for (const animation of endless()) {
        if (animation.playState !== "running") continue;
        animation.pause();
        held.add(animation);
      }
    };
    hold();
    // What comes into the page later.
    document.addEventListener("animationstart", hold);
    return () => {
      document.removeEventListener("animationstart", hold);
      for (const animation of held) if (animation.playState === "paused") animation.play();
    };
  }, [paused]);
  return <MotionScopeContext value={scope}>{children}</MotionScopeContext>;
}
