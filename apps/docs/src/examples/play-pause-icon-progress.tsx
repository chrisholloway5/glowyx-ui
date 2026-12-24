"use client";

import { PlayPauseIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

const length = 48;
const clock = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`;

export default function PlayPauseIconProgress() {
  const [playing, setPlaying] = useState(false);
  // An audio element gives these two in its timeupdate event.
  const [time, setTime] = useState(17);
  const ended = time >= length;

  useEffect(() => {
    if (!playing || ended) return;
    const timer = setInterval(() => setTime((now) => Math.min(now + 0.25, length)), 250);
    return () => clearInterval(timer);
  }, [playing, ended]);

  const runs = playing && !ended;
  return (
    <div className="flex w-full max-w-sm items-center gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <button
        type="button"
        aria-label={runs ? "Pause" : "Play"}
        className="cursor-pointer rounded-full text-primary focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        onClick={() => {
          if (ended) setTime(0);
          setPlaying(!runs);
        }}
      >
        <PlayPauseIcon on={runs} progress={time / length} size={44} weight="light" />
      </button>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Voice note from Ines</span>
        <span className="block text-muted-foreground text-sm tabular-nums">
          {clock(time)} of {clock(length)}
        </span>
      </span>
    </div>
  );
}
