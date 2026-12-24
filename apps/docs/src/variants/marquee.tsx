"use client";

import { Button, Marquee } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type marquee from "../content/items/marquee.ts";

const teams = ["Halden", "Fernmoor", "Quillet", "Ostrava"];

export default function MarqueeVariant({
  orientation,
  fade,
  reverse,
}: CombinationOf<typeof marquee>) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-72 max-w-full flex-col items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      <Marquee
        role="group"
        aria-label="Teams"
        orientation={orientation}
        fade={fade}
        reverse={reverse}
        paused={paused}
        className={orientation === "vertical" ? "h-56 text-center" : undefined}
      >
        {teams.map((team) => (
          <span key={team} className="font-bold text-lg">
            {team}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
