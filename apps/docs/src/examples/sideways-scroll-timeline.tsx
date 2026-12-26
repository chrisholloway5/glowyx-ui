"use client";

import { ScrollBox, SidewaysScroll, SidewaysScrollItem } from "glowyx-ui";
import { useState } from "react";

const years = [
  { year: 1998, text: "Two sisters mend sails in a garage behind the harbour." },
  { year: 2004, text: "The first sail with their own name on it crosses the Atlantic." },
  { year: 2009, text: "They buy the empty rope factory. It has no roof." },
  { year: 2015, text: "Old sails come back and leave as bags. Nothing is thrown away." },
  { year: 2021, text: "Thirty people work here, and nine of them learned it here." },
  { year: 2026, text: "The garage is a museum. It opens when somebody rings." },
];

export default function SidewaysScrollTimeline() {
  const [index, setIndex] = useState(0);

  return (
    <ScrollBox
      axis="y"
      label="The history of a sail loft"
      className="h-[34rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 pt-10 pb-40 text-muted-foreground">Scroll down in this box.</p>
      <SidewaysScroll
        label="The years"
        minWidth={560}
        gap={48}
        className="px-6 [--glowyx-sideways-scroll-bleed:1.5rem]"
        onIndexChange={setIndex}
        header={
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-semibold text-3xl tracking-tight">A sail loft and its years</h3>
            <p aria-hidden="true" className="shrink-0 text-muted-foreground tabular-nums">
              {index + 1} of {years.length}
            </p>
          </div>
        }
      >
        {years.map(({ year, text }) => (
          <SidewaysScrollItem key={year} className="w-72 max-w-[80cqi] border-border border-s ps-6">
            <p className="font-semibold text-5xl tabular-nums tracking-tight">{year}</p>
            <p className="mt-4 text-lg text-muted-foreground">{text}</p>
          </SidewaysScrollItem>
        ))}
      </SidewaysScroll>
      <p className="px-6 pt-40 pb-10 text-muted-foreground">The bell is on the left of the door.</p>
    </ScrollBox>
  );
}
