"use client";

import { useSpatialFocus } from "glowyx-ui";
import { useRef, useState } from "react";

/** Tiles of different widths, as on a television. */
const films = [
  { name: "The Lighthouse Year", minutes: 124, look: "from-chart-1 to-chart-2", isWide: true },
  { name: "Low Tide", minutes: 96, look: "from-chart-3 to-chart-4" },
  { name: "Paper Birds", minutes: 88, look: "from-chart-4 to-chart-5" },
  { name: "Night Ferry", minutes: 107, look: "from-chart-5 to-chart-1" },
  { name: "Salt", minutes: 91, look: "from-chart-2 to-chart-3" },
];

export default function UseSpatialFocusBasic() {
  const area = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState("");
  useSpatialFocus(area);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <p className="text-muted-foreground text-sm">Press a tile, then go on with the arrows.</p>
      <div ref={area} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {films.map(({ name, minutes, look, isWide }) => (
          <button
            key={name}
            type="button"
            onClick={() => setOpened(name)}
            className={`flex min-h-24 min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-border bg-card text-start text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring ${isWide ? "col-span-2" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`h-14 w-full bg-linear-to-br forced-color-adjust-none ${look}`}
            />
            <span className="px-3 py-2">
              <span className="block font-medium">{name}</span>
              <span className="text-muted-foreground">{minutes} min</span>
            </span>
          </button>
        ))}
      </div>
      <p role="status" className="min-h-5 text-sm">
        {opened && `Opened: ${opened}`}
      </p>
    </div>
  );
}
