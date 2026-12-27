"use client";

import { Button, type PreloadFile, Progress, usePreload } from "glowyx-ui";
import { useState } from "react";

// A sound of nothing at all, and two drawings, so that the example needs no server.
const silence =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
const drawing = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="${colour}"/><path d="M0 190h320v50H0z" fill="#0d0c24"/></svg>`,
  )}`;

const files: readonly PreloadFile[] = [
  { src: silence, as: "audio" },
  { src: drawing("#1e1b4b"), as: "image" },
  { src: drawing("#6d3b8f"), as: "image" },
];

export default function UsePreloadGame() {
  const [started, setStarted] = useState(false);
  const { status, loaded, total, failed } = usePreload(files);
  const ready = status === "done";

  return (
    <div className="w-full max-w-sm space-y-3">
      <Progress value={loaded} max={total} aria-label="Loading the game" />
      <p role="status" className="text-muted-foreground text-sm">
        {ready
          ? failed.length === 0
            ? "The game is ready."
            : `${failed.length} of them didn’t come.`
          : `${loaded} of ${total} ready`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!ready} onClick={() => setStarted(true)}>
          Start the game
        </Button>
        {/* Nobody waits for a bar for longer than a few seconds. */}
        {!ready && (
          <Button variant="outline" onClick={() => setStarted(true)}>
            Go on without it
          </Button>
        )}
      </div>
      {started && (
        <div
          role="img"
          aria-label="A harbour at night"
          style={{ backgroundImage: `url("${drawing("#1e1b4b")}")` }}
          className="aspect-4/3 w-full rounded-xl bg-muted bg-cover"
        />
      )}
    </div>
  );
}
