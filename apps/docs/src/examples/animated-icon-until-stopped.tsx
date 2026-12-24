"use client";

import { AnimatedIcon, Button, type IconMotionActions, type IconPart } from "glowyx-ui";
import { useRef, useState } from "react";

const phone: IconPart[] = [
  {
    shape: "path",
    attrs: {
      d: "M8.5 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3.5l-5-2-2 2.5a13 13 0 0 1-6-6L10.5 8z",
    },
    fill: true,
    motion: {
      keyframes: [0, 10, -10, 10, -10, 0].map((angle) => ({ rotate: `${angle}deg` })),
      duration: 600,
      origin: [12, 12],
    },
  },
];

export default function AnimatedIconUntilStopped() {
  const icon = useRef<IconMotionActions>(null);
  const [ringing, setRinging] = useState(false);

  function toggle() {
    if (ringing) icon.current?.stop();
    else icon.current?.play();
    setRinging(!ringing);
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="flex items-center gap-2 text-sm">
        <AnimatedIcon
          parts={phone}
          trigger="none"
          repeat="infinite"
          actionsRef={icon}
          size="lg"
          className="text-success forced-colors:text-inherit"
        />
        <span role="status">{ringing ? "The front desk is calling" : "No call"}</span>
      </p>
      <Button variant={ringing ? "default" : "outline"} size="sm" onClick={toggle}>
        {ringing ? "Answer" : "Call this phone"}
      </Button>
    </div>
  );
}
