"use client";

import { ThemeScope, Toggle } from "glowyx-ui";

const hours = ["9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

export default function PresetFocusInset() {
  return (
    <ThemeScope
      focus="inset"
      role="group"
      aria-label="Free hours"
      className="grid w-full max-w-xs grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border"
    >
      {hours.map((hour) => (
        <Toggle key={hour} className="h-12 rounded-none bg-background">
          {hour}
        </Toggle>
      ))}
    </ThemeScope>
  );
}
