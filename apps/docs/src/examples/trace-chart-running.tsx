"use client";

import { Button, TraceChart, type TraceSpan } from "glowyx-ui";
import { useEffect, useState } from "react";

const night = 9 * 3_600_000;
const until = night + 34_000;

/** What has begun by a time. A step that hasn't ended yet has no end. */
function spansAt(now: number): TraceSpan[] {
  const all = [
    { id: "run", name: "Tidy the inbox", start: 0, end: until, group: "agent" },
    {
      id: "read",
      parentId: "run",
      name: "Read 214 messages",
      start: 0,
      end: 14_000,
      group: "tool",
    },
    { id: "sort", parentId: "run", name: "Sort them", start: 14_000, end: 22_000, group: "model" },
    {
      id: "ask",
      parentId: "run",
      name: "Go on in the morning",
      start: night,
      end: night + 3000,
      group: "tool",
    },
    {
      id: "write",
      parentId: "run",
      name: "Write 12 answers",
      start: night + 3000,
      end: night + 27_000,
      group: "model",
    },
    {
      id: "send",
      parentId: "run",
      name: "Send them",
      start: night + 27_000,
      end: until,
      group: "tool",
    },
  ];
  return all
    .filter(({ start }) => start <= now)
    .map((span) => (span.end > now ? { ...span, end: null } : span));
}

export default function TraceChartRunning() {
  const [now, setNow] = useState(night + 11_000);
  const [playing, setPlaying] = useState(false);
  const done = now >= until;

  useEffect(() => {
    if (!playing || done) return;
    const timer = setInterval(() => setNow((time) => Math.min(until, time + 500)), 250);
    return () => clearInterval(timer);
  }, [playing, done]);

  return (
    <div className="grid w-full max-w-3xl gap-4">
      <TraceChart foldGaps spans={spansAt(now)} now={now} label="An agent tidies an inbox" />
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => {
          if (done) setNow(night);
          setPlaying(done || !playing);
        }}
      >
        {done ? "Start again" : playing ? "Pause" : "Go on"}
      </Button>
    </div>
  );
}
