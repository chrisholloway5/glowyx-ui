"use client";

import { DensityToggleIcon, Toggle, ViewToggleIcon } from "glowyx-ui";
import { useState } from "react";

const albums = [
  { name: "Harbour at dawn", pictures: 24 },
  { name: "Market stalls", pictures: 61 },
  { name: "The long walk", pictures: 38 },
  { name: "Rooftops", pictures: 17 },
];

const looks = {
  list: { roomy: "py-3.5", dense: "py-1.5" },
  grid: {
    roomy: "flex-col rounded-lg border border-border p-4",
    dense: "flex-col rounded-lg border border-border p-2",
  },
};

export default function LayoutToggleIconsToolbar() {
  const [grid, setGrid] = useState(false);
  const [dense, setDense] = useState(false);
  return (
    <section aria-label="Albums" className="w-full max-w-md">
      <div className="mb-2 flex items-center justify-end gap-1">
        {/* The icons need no state: each follows the toggle around it. */}
        <Toggle size="icon" aria-label="Grid" pressed={grid} onPressedChange={setGrid}>
          <ViewToggleIcon />
        </Toggle>
        <Toggle size="icon" aria-label="Compact rows" pressed={dense} onPressedChange={setDense}>
          <DensityToggleIcon />
        </Toggle>
      </div>
      <ul
        className={
          grid ? "grid grid-cols-2 gap-2" : "divide-y divide-border border-border border-y"
        }
      >
        {albums.map(({ name, pictures }) => (
          <li
            key={name}
            className={`flex min-w-0 justify-between gap-x-4 text-sm ${looks[grid ? "grid" : "list"][dense ? "dense" : "roomy"]}`}
          >
            <span className="min-w-0 wrap-break-word font-medium">{name}</span>
            <span className="text-muted-foreground tabular-nums">{pictures} pictures</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
