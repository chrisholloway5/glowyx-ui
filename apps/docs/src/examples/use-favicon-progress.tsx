"use client";

import {
  Button,
  Progress,
  ProgressLabel,
  ProgressValue,
  useDocumentTitle,
  useFavicon,
  useInterval,
} from "glowyx-ui";
import { useState } from "react";

export default function UseFaviconProgress() {
  const [sent, setSent] = useState(0);
  const [runs, setRuns] = useState(false);
  const isDone = sent === 100;
  const isSending = runs && !isDone;
  useInterval(() => setSent((sent) => Math.min(100, sent + 4)), isSending ? 300 : null);
  useFavicon({ progress: isSending ? sent / 100 : undefined });
  useDocumentTitle((title) => (isSending ? `${sent}% ${title}` : title));

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Progress value={sent}>
        <ProgressLabel>12 photos</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          setRuns(!isSending);
          if (isDone) setSent(0);
        }}
      >
        {isSending ? "Pause" : isDone ? "Send again" : "Send the photos"}
      </Button>
    </div>
  );
}
