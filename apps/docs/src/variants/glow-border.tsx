"use client";

import { Button, GlowBorder } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type glowBorder from "../content/items/glow-border.ts";

/** Those that move by themselves have a button that stops them. */
export default function GlowBorderVariant({
  motion,
  width,
  halo,
}: CombinationOf<typeof glowBorder>) {
  const [paused, setPaused] = useState(false);
  const moves = motion === "breathe" || motion === "turn";
  return (
    <div className="relative grid h-28 w-52 place-items-center rounded-xl border border-border bg-card">
      {moves && (
        <Button
          variant="ghost"
          size="sm"
          className="motion-reduce:hidden"
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Go on" : "Pause"}
        </Button>
      )}
      <GlowBorder motion={motion} width={width} halo={halo} paused={paused} />
    </div>
  );
}
