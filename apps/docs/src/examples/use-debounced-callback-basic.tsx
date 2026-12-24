"use client";

import { Slider, SliderLabel, SliderValue, useDebouncedCallback } from "glowyx-ui";
import { useState } from "react";

export default function UseDebouncedCallbackBasic() {
  const [brightness, setBrightness] = useState(60);
  const [sent, setSent] = useState({ brightness: 60, times: 0 });

  // The lamp is slow to answer, so it hears of a change once the slider rests.
  const send = useDebouncedCallback((next: number) => {
    setSent({ brightness: next, times: sent.times + 1 });
  }, 400);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div
        aria-hidden="true"
        className="size-20 rounded-full border border-border bg-primary transition-opacity duration-300 motion-reduce:transition-none"
        style={{ opacity: 0.1 + (sent.brightness / 100) * 0.9 }}
      />
      <Slider
        value={brightness}
        onValueChange={(next) => {
          setBrightness(next);
          send(next);
        }}
        className="w-full"
      >
        <SliderLabel>Brightness</SliderLabel>
        <SliderValue />
      </Slider>
      <p className="text-muted-foreground text-sm">
        The lamp is at {sent.brightness}. Messages sent: {sent.times}
      </p>
    </div>
  );
}
