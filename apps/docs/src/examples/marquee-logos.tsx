"use client";

import { Button, Marquee } from "glowyx-ui";
import { useState } from "react";

const teams = ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework", "Lumenry", "Tarnholt"];

export default function MarqueeLogos() {
  const [paused, setPaused] = useState(false);

  return (
    <section aria-labelledby="teams" className="w-full">
      <div className="flex items-center justify-between px-6 pb-2">
        <p id="teams" className="font-medium text-muted-foreground text-sm">
          Teams who ship with us
        </p>
        <Button
          variant="ghost"
          size="sm"
          // As wide as its longer words, so that pressing it moves nothing.
          className="min-w-32 shrink-0 motion-reduce:hidden"
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </Button>
      </div>
      <Marquee paused={paused}>
        {teams.map((team) => (
          <a
            key={team}
            href="#teams"
            className="rounded-lg px-1.5 py-1 font-bold text-xl focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {team}
          </a>
        ))}
      </Marquee>
    </section>
  );
}
