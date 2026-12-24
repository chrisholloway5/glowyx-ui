"use client";

import { ScrollArea, useScrollProgress } from "glowyx-ui";
import { useRef } from "react";

const stops = [
  { time: "06:10", place: "Harbour", note: "The first boat goes when the gate opens." },
  { time: "06:35", place: "North Pier", note: "Bicycles go on at the back." },
  { time: "07:05", place: "Lighthouse", note: "Ten minutes to stretch your legs." },
  { time: "07:40", place: "Seal Island", note: "Sit on the left to see the seals." },
  { time: "08:15", place: "Old Ferry Stage", note: "The bus to town waits for the boat." },
  { time: "08:50", place: "Market Quay", note: "The last stop, beside the fish hall." },
];

function Stop({ time, place, note }: (typeof stops)[number]) {
  const stop = useRef<HTMLLIElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  // It is done before half the way, so that the last stops get there too.
  useScrollProgress(
    stop,
    (progress) => {
      // Written straight to the element: nothing renders while people scroll.
      line.current?.style.setProperty("scale", `1 ${progress}`);
    },
    { from: 0.2, to: 0.5 },
  );

  return (
    <li ref={stop} className="group relative ps-7 pb-10 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute start-[5px] top-3 h-full w-0.5 bg-border group-last:hidden"
      >
        <span
          ref={line}
          className="block size-full origin-top bg-primary forced-colors:bg-[Highlight]"
        />
      </span>
      <span
        aria-hidden="true"
        className="absolute start-0 top-1.5 size-3 rounded-full border-2 border-primary bg-card"
      />
      <p className="font-medium">
        <span className="text-muted-foreground tabular-nums">{time}</span> {place}
      </p>
      <p className="text-muted-foreground text-sm">{note}</p>
    </li>
  );
}

export default function UseScrollProgressBasic() {
  return (
    <ScrollArea
      aria-label="Stops of the morning boat"
      className="h-72 w-full max-w-sm rounded-lg border border-border bg-card text-card-foreground"
    >
      <ol className="px-5 pt-6 pb-16">
        {stops.map((stop) => (
          <Stop key={stop.place} {...stop} />
        ))}
      </ol>
    </ScrollArea>
  );
}
