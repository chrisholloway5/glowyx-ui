"use client";

import { AnimatedRainIcon, Button, type IconMotionActions } from "glowyx-ui";
import { useRef, useState } from "react";

export default function AnimatedWeatherNow() {
  const icon = useRef<IconMotionActions>(null);
  const [raining, setRaining] = useState(false);

  function toggle() {
    if (raining) icon.current?.stop();
    else icon.current?.play();
    setRaining(!raining);
  }

  return (
    <section
      aria-label="The weather now"
      className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex items-center gap-4">
        <AnimatedRainIcon
          size={56}
          weight="light"
          look="duotone"
          trigger="none"
          repeat="infinite"
          rest={0}
          actionsRef={icon}
          className="text-info forced-colors:text-inherit"
        />
        <div className="min-w-0">
          <p className="font-semibold text-3xl tabular-nums">
            {/* Kept together, or a page from right to left shows it as C° 9. */}
            <bdi>9 °C</bdi>
          </p>
          <p className="text-muted-foreground text-sm">Rain until the evening</p>
        </div>
      </div>
      {/* What goes on for more than five seconds needs a way to stop it. */}
      <Button variant="outline" size="sm" className="self-start" onClick={toggle}>
        {raining ? "Stop the rain" : "Let it rain"}
      </Button>
    </section>
  );
}
