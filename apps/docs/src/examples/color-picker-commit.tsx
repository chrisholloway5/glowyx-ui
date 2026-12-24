"use client";

import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from "glowyx-ui";
import { useState } from "react";

export default function ColorPickerCommit() {
  const [color, setColor] = useState<string | null>("#7c3aed");
  const [saves, setSaves] = useState(0);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div
        aria-hidden="true"
        className="h-16 w-full rounded-lg forced-color-adjust-none"
        style={{ background: color ?? undefined }}
      />
      <ColorPicker
        aria-label="Cover of your profile"
        value={color}
        // While it is dragged, only the page follows.
        onValueChange={setColor}
        // At the end, once, it is sent.
        onValueCommitted={() => setSaves((saves) => saves + 1)}
      >
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPicker>
      <p role="status" className="text-muted-foreground text-sm">
        {saves === 0 ? "Not changed yet" : `Saved ${saves === 1 ? "once" : `${saves} times`}`}
      </p>
    </div>
  );
}
