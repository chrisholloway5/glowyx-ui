"use client";

import { Label, Switch } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

/** The setting of the system makes the glass solid by itself. This shows what that looks like. */
export default function EffectGlassLessTransparency() {
  const [less, setLess] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Label>
        <Switch checked={less} onCheckedChange={setLess} /> Less transparency
      </Label>
      <div className="gradient-harbour-oil rounded-xl p-6 sm:p-10">
        <div
          className="glass-thin-card rounded-lg p-5"
          style={less ? ({ "--glowyx-glass-alpha": "108%" } as CSSProperties) : undefined}
        >
          <p className="font-medium">Night crossing</p>
          <p className="mt-1 text-sm">Cabins are on deck five. The bar closes at one.</p>
        </div>
      </div>
    </div>
  );
}
