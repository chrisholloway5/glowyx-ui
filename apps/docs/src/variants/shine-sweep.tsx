"use client";

import { Button, ShineSweep } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type shineSweep from "../content/items/shine-sweep.ts";

/** Each passes every two seconds until its button is pressed. */
export default function ShineSweepVariant({ width, angle }: CombinationOf<typeof shineSweep>) {
  const [paused, setPaused] = useState(false);
  return (
    <Button size="lg" className="relative" onClick={() => setPaused(!paused)}>
      {paused ? "Go on" : "Pause the light"}
      <ShineSweep playOn="interval" interval={2} width={width} angle={angle} paused={paused} />
    </Button>
  );
}
