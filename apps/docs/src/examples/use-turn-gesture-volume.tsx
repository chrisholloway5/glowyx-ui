"use client";

import { useTurnGesture } from "glowyx-ui";
import { type KeyboardEvent, useRef, useState } from "react";

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export default function UseTurnGestureVolume() {
  const [volume, setVolume] = useState(40);
  const from = useRef(40);
  const { turnProps } = useTurnGesture({
    onStart: () => {
      from.current = volume;
    },
    // The way from 0 to 100 is three quarters of a turn.
    onTurn: ({ turned }) => setVolume(clamp(from.current + turned / 2.7)),
    onEnd: ({ canceled }) => {
      if (canceled) setVolume(from.current);
    },
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (key === "ArrowUp" || key === "ArrowRight") setVolume(clamp(volume + 5));
    else if (key === "ArrowDown" || key === "ArrowLeft") setVolume(clamp(volume - 5));
    else if (key === "Home") setVolume(0);
    else if (key === "End") setVolume(100);
    else return;
    event.preventDefault();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        {...turnProps}
        role="slider"
        tabIndex={0}
        aria-label="Volume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={volume}
        onKeyDown={onKeyDown}
        className="relative size-28 cursor-grab rounded-full border border-input bg-card focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring active:cursor-grabbing"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0"
          style={{ rotate: `${volume * 2.7 - 135}deg` }}
        >
          <span className="absolute inset-x-0 top-2 mx-auto h-5 w-1 rounded-full bg-primary forced-colors:bg-[Highlight]" />
        </span>
      </div>
      <p aria-hidden="true" className="font-medium tabular-nums">
        {volume}
      </p>
    </div>
  );
}
