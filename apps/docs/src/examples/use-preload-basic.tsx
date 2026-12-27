"use client";

import { Button, type PreloadFile, Progress, usePreload } from "glowyx-ui";
import { useState } from "react";

// Drawings in the page's own code, so that the example needs nothing from the network.
const drawing = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="${colour}"/><circle cx="240" cy="70" r="28" fill="#ffd9a0"/></svg>`,
  )}`;

const pictures: readonly PreloadFile[] = [
  { src: drawing("#1e1b4b"), as: "image" },
  { src: drawing("#6d3b8f"), as: "image" },
  { src: drawing("#d97757"), as: "image" },
];

export default function UsePreloadBasic() {
  const [open, setOpen] = useState(false);
  const { status, loaded, total, failed } = usePreload(pictures);
  const ready = status === "done";

  return (
    <div className="w-full max-w-sm space-y-3">
      <Progress value={loaded} max={total} aria-label="Pictures of the gallery" />
      <p role="status" className="text-muted-foreground text-sm">
        {ready
          ? failed.length === 0
            ? "All three are there."
            : `${failed.length} of them didn’t come.`
          : `${loaded} of ${total} ready`}
      </p>
      <Button disabled={!ready} onClick={() => setOpen(true)}>
        Open the gallery
      </Button>
      {open && (
        <ul className="grid grid-cols-3 gap-2">
          {pictures.map((picture, at) => (
            <li key={picture.src}>
              <div
                role="img"
                aria-label={`A harbour at dusk, ${at + 1} of ${pictures.length}`}
                style={{ backgroundImage: `url("${picture.src}")` }}
                className="aspect-4/3 w-full rounded-lg bg-muted bg-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
