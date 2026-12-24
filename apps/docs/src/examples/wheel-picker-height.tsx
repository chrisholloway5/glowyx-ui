"use client";

import { WheelPicker, WheelPickerColumn } from "glowyx-ui";
import { useState } from "react";

const feet = [3, 4, 5, 6, 7].map((value) => ({ value, label: `${value} ft` }));
const inches = Array.from({ length: 12 }, (_, value) => ({ value, label: `${value} in` }));

export default function WheelPickerHeight() {
  const [height, setHeight] = useState({ feet: 5, inches: 8 });
  const centimetres = Math.round((height.feet * 12 + height.inches) * 2.54);
  return (
    <div className="flex flex-col items-center gap-3">
      <WheelPicker aria-label="Your height" className="w-56">
        <WheelPickerColumn
          aria-label="Feet"
          items={feet}
          value={height.feet}
          onValueChange={(feet) => setHeight((height) => ({ ...height, feet }))}
        />
        <WheelPickerColumn
          aria-label="Inches"
          items={inches}
          value={height.inches}
          onValueChange={(inches) => setHeight((height) => ({ ...height, inches }))}
        />
      </WheelPicker>
      <p className="text-muted-foreground text-sm">
        That is <span className="font-medium text-foreground tabular-nums">{centimetres} cm</span>.
      </p>
      <input type="hidden" name="height" value={centimetres} />
    </div>
  );
}
