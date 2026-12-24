"use client";

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerEyeDropper,
  ColorPickerHue,
  ColorPickerInput,
} from "glowyx-ui";
import { useState } from "react";

export default function ColorPickerInline() {
  const [color, setColor] = useState<string | null>("#c2410c");

  return (
    <div className="flex w-full max-w-lg flex-wrap overflow-hidden rounded-lg border border-border">
      <div className="flex min-h-48 min-w-[min(10rem,100%)] flex-1 items-center justify-center bg-muted p-6">
        <div
          role="img"
          aria-label="Your shape"
          className="size-24 rounded-2xl forced-color-adjust-none"
          style={{ background: color ?? undefined }}
        />
      </div>
      <div className="w-64 max-w-full p-4">
        <p id="fill" className="mb-3 font-medium text-sm">
          Fill
        </p>
        <ColorPicker
          aria-labelledby="fill"
          className="w-full"
          value={color}
          onValueChange={setColor}
        >
          <ColorPickerArea />
          <div className="flex items-center gap-2">
            <ColorPickerEyeDropper />
            <ColorPickerHue />
          </div>
          <ColorPickerInput channels />
        </ColorPicker>
      </div>
    </div>
  );
}
