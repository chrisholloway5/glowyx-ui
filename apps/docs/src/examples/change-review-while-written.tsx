"use client";

import { Button, ChangeReview, useInterval } from "glowyx-ui";
import { useState } from "react";

const before =
  "Please note that the pool will unfortunately have to remain closed on Tuesday morning, due to the fact that the water is being changed. We open again at 14:00.";
const after =
  "The pool is closed on Tuesday morning, because we change the water. We open again at 14:00.";

export default function ChangeReviewWhileWritten() {
  const [length, setLength] = useState(after.length);
  const isWriting = length < after.length;
  useInterval(() => setLength((now) => now + 3), isWriting ? 60 : null);
  return (
    <div className="flex max-w-prose flex-col items-start gap-4">
      <Button variant="outline" size="sm" disabled={isWriting} onClick={() => setLength(0)}>
        Write it again
      </Button>
      <ChangeReview before={before} after={after.slice(0, length)} streaming={isWriting} />
    </div>
  );
}
