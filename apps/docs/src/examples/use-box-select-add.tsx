"use client";

import { Checkbox, useBoxSelect } from "glowyx-ui";
import { useState } from "react";

const seats = Array.from({ length: 24 }, (_, i) => `${"ABC"[Math.floor(i / 8)]}${(i % 8) + 1}`);

export default function UseBoxSelectAdd() {
  // What was chosen before stays apart from what the box says, so that Escape can go back to it.
  const [{ kept, boxed }, setSeats] = useState<{ kept: string[]; boxed: string[] | null }>({
    kept: ["B4", "B5"],
    boxed: null,
  });
  const chosen = boxed ?? kept;

  const { rect, boxProps } = useBoxSelect({
    onSelect: (ids, { additive }) =>
      setSeats(({ kept }) => ({
        kept,
        boxed: additive ? [...new Set([...kept, ...ids])] : ids,
      })),
    onEnd: ({ canceled }) =>
      setSeats(({ kept, boxed }) => ({
        kept: canceled ? kept : (boxed ?? kept),
        boxed: null,
      })),
  });

  const toggle = (seat: string, checked: boolean) =>
    setSeats(({ kept }) => ({
      kept: checked ? [...kept, seat] : kept.filter((other) => other !== seat),
      boxed: null,
    }));

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <div
        {...boxProps}
        className="relative grid grid-cols-4 gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground sm:grid-cols-8"
      >
        {seats.map((seat) => (
          <label key={seat} data-id={seat} className="flex flex-col items-center gap-1 text-xs">
            <Checkbox
              checked={chosen.includes(seat)}
              onCheckedChange={(checked) => toggle(seat, checked)}
            />
            {seat}
          </label>
        ))}
        {rect && (
          <div
            className="pointer-events-none absolute rounded-sm border border-primary bg-primary/20"
            style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
          />
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        Hold Shift while you draw to add to your seats. Escape takes the box back.
      </p>
      <p role="status" className="text-sm">
        {rect ? "Choosing" : `${chosen.length} seats chosen`}
      </p>
    </div>
  );
}
