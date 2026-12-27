"use client";

import { PhotoGrid, SamplePicture, type SampleScene } from "glowyx-ui";
import { useState } from "react";

/** Yours are files, and need no `renderPhoto`. It is for an image component of your framework. */
const photos = (
  [
    ["harbour", "The harbour, ten minutes before the lamps come on"],
    ["table", "Breakfast for one, and a second cup"],
    ["street", "Three houses on the way to the market"],
    ["hills", "The house on the hill"],
    ["object", "A vase from the kiln next door"],
    ["workshop", "Every tool in its place, for once"],
    ["room", "The reading chair"],
    ["instrument", "An hour of scales"],
    ["dish", "What became of the vegetables"],
  ] as const
).map(([id, alt]) => ({
  id,
  src: `/photos/${id}.jpg`,
  alt,
  caption: alt,
  width: 1200,
  height: 800,
}));

export default function PhotoGridSquares() {
  const [pressed, setPressed] = useState<number>();
  return (
    <div className="w-full max-w-xl">
      <PhotoGrid
        photos={photos}
        label="Photos by Rūta Vaitkienė"
        layout="squares"
        caption="overlay"
        onPhotoClick={setPressed}
        renderPhoto={({ id, alt }) => <SamplePicture scene={id as SampleScene} label={alt} />}
      />
      <p role="status" className="mt-3 text-muted-foreground text-sm">
        {pressed === undefined ? "Press a photo." : photos[pressed]?.alt}
      </p>
    </div>
  );
}
