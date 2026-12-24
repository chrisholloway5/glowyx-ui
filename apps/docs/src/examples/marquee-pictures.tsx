"use client";

import { Button, ImagePlaceholder, Marquee } from "glowyx-ui";
import { useState } from "react";

/** Each stands for a photo: `<img src="…" alt="…" className="w-full rounded-lg" />`. */
const left = [
  { name: "The harbour at dawn", ratio: "portrait" },
  { name: "Nets on the quay", ratio: "square" },
  { name: "The old lighthouse", ratio: "video" },
] as const;
const right = [
  { name: "Boats coming home", ratio: "video" },
  { name: "The fish market", ratio: "portrait" },
  { name: "A gull on a post", ratio: "square" },
] as const;

const pictures = (list: typeof left | typeof right) =>
  list.map(({ name, ratio }) => (
    <figure key={name}>
      <ImagePlaceholder kind="image" ratio={ratio} className="w-full rounded-lg" />
      <figcaption className="pt-1.5 text-muted-foreground text-sm">{name}</figcaption>
    </figure>
  ));

export default function MarqueePictures() {
  const [paused, setPaused] = useState(false);
  const column = { orientation: "vertical", role: "group", gap: 20, paused } as const;

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-4">
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      <div className="grid w-full grid-cols-2">
        <Marquee {...column} aria-label="Pictures, first column" className="h-96">
          {pictures(left)}
        </Marquee>
        <Marquee {...column} reverse aria-label="Pictures, second column" className="h-96">
          {pictures(right)}
        </Marquee>
      </div>
    </div>
  );
}
