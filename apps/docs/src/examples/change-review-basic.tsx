"use client";

import { Button, ChangeReview } from "glowyx-ui";
import { useState } from "react";

const before =
  "As many of you know, the gate of the allotments is going to be locked from the first of November. If you need a key, please get in touch with Marta before the end of October, as she is ordering all of the keys together.";
const after =
  "The gate of the allotments will be locked from 1 November. If you need a key, please tell Marta before the end of October, as she is ordering them together.";

export default function ChangeReviewBasic() {
  const [text, setText] = useState<string | null>(null);
  if (text === null) {
    return (
      <ChangeReview before={before} after={after} onFinish={setText} className="max-w-prose" />
    );
  }
  return (
    <div className="flex max-w-prose flex-col items-start gap-4">
      <p>{text}</p>
      <Button variant="outline" size="sm" onClick={() => setText(null)}>
        Look at the changes again
      </Button>
    </div>
  );
}
