"use client";

import { Button, useAutoAdvance } from "glowyx-ui";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useRef, useState } from "react";

const tips = [
  "Water in the morning, before the sun is high.",
  "Turn the pots a little each week, so that the stems grow straight.",
  "Leave the first tomatoes until they come off by themselves.",
];

export default function UseAutoAdvanceCarousel() {
  const region = useRef<HTMLElement>(null);
  const [value, setValue] = useState(0);
  const { playing, canPlay, toggle, stop } = useAutoAdvance({
    ref: region,
    count: tips.length,
    value,
    onValueChange: setValue,
  });
  const go = (by: number) => {
    stop();
    setValue((value + by + tips.length) % tips.length);
  };

  return (
    <section
      ref={region}
      aria-roledescription="carousel"
      aria-label="Tips for the balcony"
      className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border p-5"
    >
      <div className="flex items-center gap-1">
        {canPlay && (
          <Button
            size="icon"
            variant="ghost"
            aria-label={playing ? "Stop changing" : "Start changing"}
            onClick={toggle}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="ms-auto"
          aria-label="Previous tip"
          onClick={() => go(-1)}
        >
          <ChevronLeftIcon className="rtl:rotate-180" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Next tip" onClick={() => go(1)}>
          <ChevronRightIcon className="rtl:rotate-180" />
        </Button>
      </div>
      {/* Quiet while it changes by itself; read aloud once people turn the tips themselves. */}
      <div aria-live={playing ? "off" : "polite"} className="min-h-24">
        <p className="text-muted-foreground text-sm">
          Tip {value + 1} of {tips.length}
        </p>
        <p className="mt-1">{tips[value]}</p>
      </div>
    </section>
  );
}
