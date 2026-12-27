"use client";

import { Button, type DeviceTiltStatus, useDebouncedValue, useDeviceTilt } from "glowyx-ui";

const words: Record<DeviceTiltStatus, string> = {
  idle: "Lay your phone on a table or a shelf.",
  asking: "Waiting for the sensor.",
  on: "Move the bubble into the ring.",
  refused: "Your phone may not tell this page how it is held.",
  unavailable: "There is no sensor here. Open this page on a phone.",
};

const bound = (degrees: number) => Math.max(-20, Math.min(20, degrees));

export default function UseDeviceTiltBasic() {
  const { status, tilt, start, stop } = useDeviceTilt();
  const { front, side } = tilt ?? { front: 0, side: 0 };
  const isLevel = status === "on" && Math.abs(front) < 1 && Math.abs(side) < 1;
  // Said only once it lies still, or a hand that trembles would have it said again and again.
  const saysLevel = useDebouncedValue(isLevel, 600);

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <div
        aria-hidden="true"
        className={`relative size-40 rounded-full border-2 ${isLevel ? "border-primary" : "border-border"} bg-muted`}
      >
        <div className="absolute inset-0 m-auto size-12 rounded-full border border-foreground/40" />
        {/* A bubble goes to the side that is higher. */}
        <div
          className="absolute inset-0 m-auto size-10 rounded-full bg-primary/70 forced-colors:bg-[Highlight]"
          style={{ transform: `translate(${-bound(side) * 2.5}px, ${-bound(front) * 2.5}px)` }}
        />
      </div>
      <p role="status" className="text-center text-sm">
        {status === "on" && saysLevel ? "It lies level." : words[status]}
      </p>
      {status === "on" && (
        <p className="text-muted-foreground text-sm tabular-nums">
          {side.toFixed(1)}° to the side, {front.toFixed(1)}° to the front
        </p>
      )}
      {/* One button for both, so that the focus stays on it. */}
      <Button
        variant={status === "on" ? "outline" : "default"}
        onClick={status === "on" ? stop : start}
      >
        {status === "on" ? "Stop" : "Measure"}
      </Button>
    </div>
  );
}
