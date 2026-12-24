"use client";

import { Banner, BannerActions, BannerClose, BannerContent } from "glowyx-ui";
import { useRef } from "react";

const stops = [
  ["Harbour", "07:10"],
  ["Fish market", "07:14"],
  ["Town hall", "07:19"],
  ["Hospital", "07:26"],
  ["North bridge", "07:31"],
  ["Mill lane", "07:35"],
  ["School", "07:40"],
  ["Forest edge", "07:48"],
  ["Lake", "07:55"],
];

export default function BannerSticky() {
  const page = useRef<HTMLElement>(null);
  return (
    // Stands for the page. In an app, put the banner first in the body and leave out target.
    <section
      ref={page}
      aria-label="Line 4"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-72 w-full overflow-y-auto border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <Banner position="sticky" target={page} tone="warning" label="Disruption">
        <BannerContent>Line 4 doesn't stop at the town hall until Friday.</BannerContent>
        <BannerActions>
          <a href="#detour">See the detour</a>
        </BannerActions>
        <BannerClose />
      </Banner>
      <ul className="flex flex-col px-4">
        {stops.map(([stop, time]) => (
          <li key={stop} className="flex justify-between border-border border-b py-3">
            {stop}
            <span className="text-muted-foreground tabular-nums">{time}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
