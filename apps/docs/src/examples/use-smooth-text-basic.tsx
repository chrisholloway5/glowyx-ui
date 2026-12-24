"use client";

import { Button, CopyButton, useInterval, useSmoothText } from "glowyx-ui";
import { useState } from "react";

const answer =
  "Water the lemon tree when the top two centimetres of soil are dry, which is about once a week in summer and every three weeks in winter. Let the water run out at the bottom, and empty the saucer after ten minutes. Yellow leaves mostly mean too much water, curled ones too little.";

export default function UseSmoothTextBasic() {
  // Stands in for your stream, which sends some 60 letters twice a second.
  const [length, setLength] = useState(answer.length);
  const streaming = length < answer.length;
  useInterval(() => setLength(length + 60), streaming ? 500 : null);

  const { text, done } = useSmoothText(answer.slice(0, length), { streaming });

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <p className="min-h-40 text-sm leading-relaxed">{text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setLength(0)}>
          Ask again
        </Button>
        {/* What acts on the whole answer waits until all of it can be read. */}
        {done && <CopyButton value={answer} label="Copy the answer" size="sm" />}
      </div>
    </div>
  );
}
