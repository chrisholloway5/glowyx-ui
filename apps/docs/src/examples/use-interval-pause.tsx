"use client";

import { Label, Switch, useInterval } from "glowyx-ui";
import { useState } from "react";

const tips = [
  "Water in the morning, before the sun is high.",
  "Turn the pots a little each week.",
  "Leave the first tomatoes until they come off by themselves.",
];

export default function UseIntervalPause() {
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);

  useInterval(() => setIndex((index + 1) % tips.length), playing ? 4000 : null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="flex min-h-24 items-center rounded-lg border border-border p-4">
        {tips[index]}
      </p>
      <Label>
        <Switch checked={playing} onCheckedChange={setPlaying} /> Change the tip every four seconds
      </Label>
    </div>
  );
}
