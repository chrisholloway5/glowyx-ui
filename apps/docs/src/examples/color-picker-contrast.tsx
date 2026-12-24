"use client";

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContrast,
  ColorPickerHue,
  ColorPickerInput,
} from "glowyx-ui";
import { useState } from "react";

const paper = "#fef3c7";

export default function ColorPickerContrastExample() {
  const [color, setColor] = useState<string | null>("#92400e");

  return (
    <div className="flex w-full max-w-lg flex-wrap items-start gap-6">
      <ColorPicker aria-label="Text colour" value={color} onValueChange={setColor}>
        <ColorPickerArea />
        <ColorPickerHue />
        <ColorPickerInput />
        <ColorPickerContrast against={paper} />
      </ColorPicker>
      <p
        className="min-w-40 flex-1 rounded-lg p-4 text-sm forced-color-adjust-none"
        style={{ background: paper, color: color ?? undefined }}
      >
        We are closed on Monday. Orders made before noon on Saturday still leave the same day.
      </p>
    </div>
  );
}
