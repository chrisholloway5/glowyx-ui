"use client";

import { Button, PhotoGrid, type PhotoGridPhoto, SamplePicture } from "glowyx-ui";
import { useState } from "react";

const scenes = ["hills", "harbour", "facade", "street", "studio", "plan", "site", "room"] as const;
const total = 40;

/** Outside of the component, so that ten more photos draw none of those before them again. */
const renderPhoto = ({ alt }: PhotoGridPhoto, { index }: { index: number }) => (
  <SamplePicture
    scene={scenes[index % scenes.length] ?? "hills"}
    light={index % 3 === 1 ? "dusk" : "day"}
    seed={index + 1}
    label={alt}
  />
);

const photos = Array.from({ length: total }, (_, at) => ({
  src: `/archive/${at + 1}.jpg`,
  alt: `Photo ${at + 1} of the archive`,
  width: [1500, 900, 1600, 1000, 1500][at % 5],
  height: [1000, 1200, 900, 1000, 1000][at % 5],
}));

export default function PhotoGridMore() {
  const [count, setCount] = useState(10);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <PhotoGrid
        photos={photos.slice(0, count)}
        label="Archive"
        rowHeight={130}
        renderPhoto={renderPhoto}
      />
      <p role="status" className="text-muted-foreground text-sm">
        {count} of {total} photos
      </p>
      {count < total && (
        <Button variant="outline" onClick={() => setCount(count + 10)}>
          Show ten more
        </Button>
      )}
    </div>
  );
}
