"use client";

import { Switch, useScrollSync } from "glowyx-ui";
import { type RefObject, useId, useRef, useState } from "react";

/** What it cost last year and costs now, in cents. */
const prices: Array<[name: string, before: number, now: number]> = [
  ["Beetroot", 240, 240],
  ["Broad beans", 310, 340],
  ["Carrots", 220, 220],
  ["Chard", 260, 260],
  ["Courgettes", 350, 380],
  ["Fennel", 290, 290],
  ["Kale", 230, 210],
  ["Leeks", 270, 270],
  ["Lettuce", 180, 195],
  ["Parsnips", 250, 250],
  ["Peas", 330, 330],
  ["Radishes", 170, 185],
  ["Spinach", 240, 240],
  ["Tomatoes", 420, 460],
];

function List({
  listRef,
  name,
  year,
}: {
  listRef: RefObject<HTMLElement | null>;
  name: string;
  year: 1 | 2;
}) {
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-2 font-medium text-sm">{name}</p>
      <section
        ref={listRef}
        aria-label={name}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="h-56 overflow-y-auto rounded-lg border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <ul className="divide-y divide-border text-sm">
          {prices.map((row) => (
            <li
              key={row[0]}
              className={`flex justify-between gap-2 px-3 py-2 ${row[1] === row[2] ? "" : "bg-muted font-medium"}`}
            >
              <span className="truncate">{row[0]}</span>
              <span className="tabular-nums">€{(row[year] / 100).toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function UseScrollSyncDistance() {
  const id = useId();
  const before = useRef<HTMLElement>(null);
  const now = useRef<HTMLElement>(null);
  const [together, setTogether] = useState(true);
  useScrollSync([before, now], { by: "distance", enabled: together });

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex gap-3">
        <List listRef={before} name="Seeds last year" year={1} />
        <List listRef={now} name="Seeds this year" year={2} />
      </div>
      <div className="flex items-center gap-2">
        <Switch id={id} checked={together} onCheckedChange={setTogether} />
        <label htmlFor={id} className="text-sm">
          Scroll them together
        </label>
      </div>
    </div>
  );
}
