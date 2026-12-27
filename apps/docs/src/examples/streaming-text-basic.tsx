"use client";

import { Button, StreamingText, useInterval } from "glowyx-ui";
import { useState } from "react";

const answer = `Water the lemon tree when the top two centimetres of soil are dry. That is about once a week in summer, and every three weeks in winter.

Let the water run out at the bottom, and empty the saucer after ten minutes.
Yellow leaves mostly mean too much water, curled ones too little.`;

export default function StreamingTextBasic() {
  // Stands in for your stream, which sends some 60 letters four times a second.
  const [length, setLength] = useState(answer.length);
  const streaming = length < answer.length;
  useInterval(() => setLength(length + 60), streaming ? 250 : null);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <StreamingText
        text={answer.slice(0, length)}
        streaming={streaming}
        className="min-h-40 w-full text-sm leading-relaxed"
      />
      <Button variant="outline" size="sm" onClick={() => setLength(0)}>
        Ask again
      </Button>
    </div>
  );
}
