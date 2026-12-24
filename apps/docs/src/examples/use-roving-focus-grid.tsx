"use client";

import { useRovingFocus } from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

/** Six hues, each from light to dark. */
const hues = { Rose: 10, Amber: 75, Moss: 135, Teal: 190, Blue: 255, Violet: 300 };
const shades = [
  { name: "Pale", lightness: 0.86, chroma: 0.07 },
  { name: "Soft", lightness: 0.74, chroma: 0.11 },
  { name: "Strong", lightness: 0.52, chroma: 0.12 },
  { name: "Deep", lightness: 0.36, chroma: 0.08 },
];
const colors = shades.flatMap(({ name, lightness, chroma }) =>
  Object.entries(hues).map(([hue, angle]) => ({
    name: `${name} ${hue.toLowerCase()}`,
    fill: `oklch(${lightness} ${chroma} ${angle})`,
    tick: lightness > 0.6 ? "text-black" : "text-white",
  })),
);

export default function UseRovingFocusGrid() {
  const [chosen, setChosen] = useState("Strong teal");
  const { rootProps, itemProps, active } = useRovingFocus({ columns: "auto" });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div
        role="toolbar"
        aria-label="Label colour"
        className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] justify-items-center gap-2"
        {...rootProps}
      >
        {colors.map(({ name, fill, tick }) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={name === chosen}
            className="cursor-pointer rounded-full focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            onClick={() => setChosen(name)}
            {...itemProps(name, { selected: name === chosen })}
          >
            {/* The colour is what the button is about, so forced colours leave it. */}
            <span
              className={`flex size-9 items-center justify-center rounded-full border border-foreground/20 forced-color-adjust-none ${tick}`}
              style={{ backgroundColor: fill }}
            >
              {name === chosen && <CheckIcon aria-hidden="true" className="size-4" />}
            </span>
          </button>
        ))}
      </div>
      <p className="text-muted-foreground text-sm">
        Chosen: <span className="text-foreground">{chosen}</span>. Tab comes to:{" "}
        <span className="text-foreground">{active ?? chosen}</span>.
      </p>
    </div>
  );
}
