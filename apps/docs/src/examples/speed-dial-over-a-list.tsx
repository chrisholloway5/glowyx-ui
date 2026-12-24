"use client";

import { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger } from "glowyx-ui";
import { BikeIcon, FootprintsIcon, WavesIcon } from "lucide-react";
import { useRef } from "react";

const days = [
  ["Monday", "Walked 4 km along the canal"],
  ["Tuesday", "Rest"],
  ["Wednesday", "Swam 30 lengths"],
  ["Thursday", "Cycled to work and back"],
  ["Friday", "Rest"],
  ["Saturday", "Walked 11 km in the hills"],
  ["Sunday", "Swam in the lake"],
  ["Monday", "Cycled 22 km against the wind"],
  ["Tuesday", "Walked to the market"],
  ["Wednesday", "Rest"],
  ["Thursday", "Swam 40 lengths"],
  ["Friday", "Walked 6 km with the dog"],
];

export default function SpeedDialOverAList() {
  const list = useRef<HTMLElement>(null);
  return (
    <div className="relative h-80 w-full max-w-md overflow-hidden rounded-lg border border-border">
      <SpeedDial>
        <SpeedDialTrigger strategy="absolute" hideOnScroll target={list} aria-label="Add" />
        <SpeedDialContent>
          <SpeedDialItem icon={<FootprintsIcon />}>Walk</SpeedDialItem>
          <SpeedDialItem icon={<BikeIcon />}>Ride</SpeedDialItem>
          <SpeedDialItem icon={<WavesIcon />}>Swim</SpeedDialItem>
        </SpeedDialContent>
      </SpeedDial>
      <section
        ref={list}
        aria-label="Two weeks"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        // The room at the end is the button's height and twice its offset, so that no row stays covered.
        className="h-full overflow-y-auto rounded-lg pb-24 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset forced-colors:focus-visible:-outline-offset-2"
      >
        <ul className="flex flex-col px-4">
          {days.map(([day, done], i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the rows never change places
            <li key={i} className="border-border border-b py-3">
              <span className="block text-muted-foreground text-sm">{day}</span>
              {done}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
