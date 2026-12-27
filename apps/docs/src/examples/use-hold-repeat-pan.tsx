"use client";

import { Button, useHoldRepeat } from "glowyx-ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

const years = Array.from({ length: 60 }, (_, index) => 1966 + index);

export default function UseHoldRepeatPan() {
  const strip = useRef<HTMLElement>(null);
  // The longer it is held, the further each step goes.
  const pan = (way: number, count: number) => {
    const sign = strip.current?.matches(":dir(rtl)") ? -1 : 1;
    strip.current?.scrollBy({ left: way * sign * Math.min(120, 24 + count * 4) });
  };
  const back = useHoldRepeat((count) => pan(-1, count), { every: 50, fastest: 16 });
  const on = useHoldRepeat((count) => pan(1, count), { every: 50, fastest: 16 });

  return (
    <div className="flex w-full max-w-md items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Earlier years" {...back}>
        <ChevronLeft aria-hidden className="rtl:rotate-180" />
      </Button>
      <section
        ref={strip}
        aria-label="Years"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-card [scrollbar-width:none] focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <ul className="flex w-max text-sm tabular-nums">
          {years.map((year) => (
            <li key={year} className="border-border border-e px-4 py-3 last:border-e-0">
              {year}
            </li>
          ))}
        </ul>
      </section>
      <Button variant="outline" size="icon" aria-label="Later years" {...on}>
        <ChevronRight aria-hidden className="rtl:rotate-180" />
      </Button>
    </div>
  );
}
