"use client";

import { Button, ImagePlaceholder, useImageStatus } from "glowyx-ui";
import { useState } from "react";

const broken = "data:image/png;base64,AAAA";
const map = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#dbe7d5"/><path d="M0 210c90-60 150 20 240-20s150-90 240-50v160H0z" fill="#a9cbe3"/><path d="M40 0l90 130 150 20 60 150M130 130L250 0" fill="none" stroke="#fff" stroke-width="14"/><circle cx="280" cy="150" r="11" fill="#4338ca"/></svg>',
)}`;

export default function UseImageStatusTryAgain() {
  // The first address is broken on purpose.
  const [src, setSrc] = useState(broken);
  const { status, ...image } = useImageStatus(src);

  return (
    <div className="w-full max-w-sm">
      {status === "error" ? (
        <ImagePlaceholder kind="map" ratio={16 / 10}>
          The map didn’t load
        </ImagePlaceholder>
      ) : (
        // biome-ignore lint/performance/noImgElement: a framework's image component takes the same props.
        <img
          {...image}
          src={src}
          alt="The way to the workshop, past the river"
          className="aspect-16/10 w-full rounded-xl bg-muted object-cover"
        />
      )}
      <div className="mt-3 flex items-center justify-between gap-4">
        <p role="status" className="text-muted-foreground text-sm">
          {status === "loaded" ? "By the second bridge" : "No map yet"}
        </p>
        <Button variant="outline" size="sm" onClick={() => setSrc(map)}>
          Load it again
        </Button>
      </div>
    </div>
  );
}
