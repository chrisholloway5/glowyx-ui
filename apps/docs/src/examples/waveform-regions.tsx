"use client";

import { Waveform } from "glowyx-ui";
import { useState } from "react";

/** Yours come from audioPeaks, or from your server with the file. */
const peaks = Array.from({ length: 400 }, (_, i) =>
  Math.abs(Math.sin(i / 7) * Math.sin(i / 31) * (0.7 + 0.3 * Math.sin(i * 1.7))),
);

const parts = [
  { start: 0, end: 300, label: "Welcome" },
  { start: 300, end: 1260, label: "How the harbour was built" },
  { start: 1260, end: 1800, label: "Questions" },
];

export default function WaveformRegions() {
  const [time, setTime] = useState(420);

  return (
    <Waveform
      label="Go to a place in the talk"
      peaks={peaks}
      size="lg"
      value={time}
      duration={1800}
      onSeek={setTime}
      regions={parts}
      ruler
      className="max-w-2xl"
    />
  );
}
