"use client";

import { Button, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

export default function EffectShadowsStrength() {
  const [strength, setStrength] = useState(100);
  return (
    <div
      className="flex w-full max-w-md flex-col gap-8"
      style={{ "--glowyx-shadow-strength": strength / 100 } as CSSProperties}
    >
      <Slider
        min={0}
        max={200}
        step={10}
        value={strength}
        onValueChange={(value) => setStrength(Number(value))}
      >
        <SliderLabel>Strength of the shadows, in percent</SliderLabel>
        <SliderValue />
      </Slider>
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-step-md">
        <p className="font-medium">Harbour office</p>
        <div className="shadow-inset-md rounded-md border border-border bg-background px-3 py-2 text-sm">
          Berth 14, until Friday
        </div>
        <div className="ms-10 -me-3 rounded-lg border border-border bg-popover p-4 text-popover-foreground text-sm shadow-step-xl">
          Low water is at 16:20. Leave before three.
        </div>
        <Button className="shadow-step-sm self-start">Keep the berth</Button>
      </div>
    </div>
  );
}
