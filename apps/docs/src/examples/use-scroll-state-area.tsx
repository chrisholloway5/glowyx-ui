"use client";

import { useScrollState } from "glowyx-ui";
import { useRef } from "react";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function UseScrollStateArea() {
  const row = useRef<HTMLElement>(null);
  const { atStart, atEnd } = useScrollState({ target: row, axis: "x" });
  const edge =
    "pointer-events-none absolute inset-y-px w-10 from-background to-transparent transition-opacity motion-reduce:transition-none forced-colors:hidden";
  return (
    <div className="relative w-full max-w-sm">
      <section
        ref={row}
        aria-label="Opening hours"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="overflow-x-auto rounded-lg border border-border p-3 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <ul className="flex w-max gap-2 text-sm">
          {days.map((day, index) => (
            <li key={day} className="rounded-md bg-muted px-4 py-3">
              <span className="block font-medium">{day}</span>
              <span className="text-muted-foreground">{index < 5 ? "8 to 18" : "10 to 14"}</span>
            </li>
          ))}
        </ul>
      </section>
      <div
        className={`${edge} start-px rounded-s-[calc(var(--radius)-1px)] bg-linear-to-r rtl:bg-linear-to-l ${atStart ? "opacity-0" : ""}`}
      />
      <div
        className={`${edge} end-px rounded-e-[calc(var(--radius)-1px)] bg-linear-to-l rtl:bg-linear-to-r ${atEnd ? "opacity-0" : ""}`}
      />
    </div>
  );
}
