"use client";

import { Button, ImagePlaceholder, PulseRing } from "glowyx-ui";
import { useState } from "react";

const ferries = [
  { name: "Seagull", state: "delayed by 20 minutes", late: true, at: "start-[14%] top-[36%]" },
  { name: "Heron", state: "on time", late: false, at: "start-[44%] top-[72%]" },
  { name: "Osprey", state: "delayed by 5 minutes", late: true, at: "start-[62%] top-[24%]" },
];

export default function PulseRingMapPoints() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-4">
      {/* The placeholder stands for a map of your own. */}
      <div className="relative w-full overflow-hidden rounded-xl border border-border">
        <ImagePlaceholder kind="map" ratio="video" />
        <ul aria-label="Ferries">
          {ferries.map(({ name, state, late, at }) => (
            <li key={name} className={`absolute flex items-center gap-2 ${at}`}>
              <PulseRing active={late} distance={14} color="var(--destructive)" paused={paused}>
                <span
                  className={`size-3 rounded-full border-2 border-background ${late ? "bg-destructive" : "bg-success"}`}
                />
              </PulseRing>
              <span className="rounded-md bg-background px-1.5 py-0.5 font-medium text-xs">
                {name}
                <span className="sr-only">, {state}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
