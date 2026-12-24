"use client";

import { Button, PageDots, useAutoAdvance } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { useId, useRef, useState } from "react";

const views = [
  { name: "Morning at the pass", sky: "from-[#f7d9b0] via-[#d98d6a] to-[#4b3550]" },
  { name: "Noon on the glacier", sky: "from-[#dff1fb] via-[#8fbbd6] to-[#2f5673]" },
  { name: "Evening by the lake", sky: "from-[#5a4a86] via-[#a3527c] to-[#23162f]" },
];

export default function PageDotsTimed() {
  const id = useId();
  const region = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const { playing, canPlay, toggle, stop, progress } = useAutoAdvance({
    ref: region,
    count: views.length,
    value: at,
    onValueChange: setAt,
  });
  return (
    <section
      ref={region}
      aria-roledescription="carousel"
      aria-label="Views from the hut"
      className="relative aspect-3/2 w-full max-w-md overflow-hidden rounded-xl"
    >
      {views.map(({ name, sky }, index) => (
        <div
          key={name}
          id={`${id}${index}`}
          role="tabpanel"
          aria-label={name}
          // Out of sight and out of reach, but there for the dot that shows it.
          className={`absolute inset-0 flex items-end bg-linear-to-b p-4 pb-12 transition-opacity duration-500 motion-reduce:transition-none ${sky} ${index === at ? "" : "invisible opacity-0"}`}
        >
          <p className="rounded-md bg-black/65 px-2.5 py-1 font-medium text-sm text-white">
            {name}
          </p>
        </div>
      ))}
      {canPlay && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute end-3 top-3"
          aria-label={playing ? "Stop changing" : "Start changing"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
      )}
      <div className="absolute inset-x-3 bottom-2">
        <PageDots
          variant="line"
          tone="on-image"
          label="Views"
          count={views.length}
          value={at}
          onValueChange={(next) => {
            stop();
            setAt(next);
          }}
          panelId={(index) => `${id}${index}`}
          labels={{ item: (place) => views[place - 1]?.name ?? "" }}
          progress={playing ? progress : undefined}
        />
      </div>
    </section>
  );
}
