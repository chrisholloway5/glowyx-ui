"use client";

import { Button, useInterval, useSmoothText } from "glowyx-ui";
import { useState } from "react";

const story =
  "The night train left Lisbon at half past nine with eleven passengers and a crate of oranges. By midnight the oranges had been shared out, and everybody knew where everybody else was going. 🍊 Only the woman by the window had not said a word.";

/** How much a network sends at a time: a little, then a lot. */
const lumps = [12, 70, 8, 95, 20, 60];

export default function UseSmoothTextEvenPace() {
  const [sent, setSent] = useState(lumps.length);
  const streaming = sent < lumps.length;
  useInterval(() => setSent(sent + 1), streaming ? 700 : null);

  const length = lumps.slice(0, sent).reduce((sum, lump) => sum + lump, 0);
  const full = streaming ? story.slice(0, length) : story;
  // As late as the next lump, so that the text never stands still in between.
  const { text } = useSmoothText(full, { streaming, lag: 700 });

  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-4">
      <div className="grid w-full gap-6 sm:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h3 className="font-medium text-sm">As it arrives</h3>
          <p className="min-h-44 text-muted-foreground text-sm leading-relaxed">{full}</p>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-medium text-sm">With useSmoothText</h3>
          <p className="min-h-44 text-sm leading-relaxed">{text}</p>
        </section>
      </div>
      <Button variant="outline" size="sm" onClick={() => setSent(0)}>
        Send it again
      </Button>
    </div>
  );
}
