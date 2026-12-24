"use client";

import {
  Button,
  Image,
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  ImageCompareHandle,
} from "glowyx-ui";
import { useState } from "react";

// Drawn here so that nothing has to be loaded.
const draw = (sky: string, sun: string, far: string, near: string, lake: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><path fill="${sky}" d="M0 0h960v540H0z"/><circle cx="650" cy="190" r="58" fill="${sun}"/><path fill="${far}" d="M0 330l170-150 130 110 150-170 190 200 130-90 190 140v170H0z"/><path fill="${near}" d="M0 390l240-60 230 50 220-60 270 70v150H0z"/><path fill="${lake}" d="M0 440h960v100H0z"/><path fill="${sun}" opacity=".6" d="M600 456h100v8H600zM580 480h140v8H580zM616 506h70v8h-70z"/></svg>`,
  )}`;

const original = draw("#aeb4bd", "#d5d3cb", "#8f969f", "#6f767d", "#99a0a8");
const edited = draw("#f6b78f", "#fff1cf", "#8a6fae", "#4c3f78", "#c98aa0");

export default function ImageCompareControlled() {
  const [shown, setShown] = useState(35);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <ImageCompare
        value={shown}
        onValueChange={setShown}
        beforeLabel="Original"
        afterLabel="Edited"
        label="Compare the original with your edit"
      >
        <ImageCompareBefore>
          <Image src={original} alt="A lake at dusk, flat and grey" ratio="video" />
        </ImageCompareBefore>
        <ImageCompareAfter>
          <Image src={edited} alt="The same lake in warm evening light" ratio="video" />
        </ImageCompareAfter>
        <ImageCompareHandle>
          <span className="block h-14 w-3 rounded-full border border-black/20 bg-white shadow-md" />
        </ImageCompareHandle>
      </ImageCompare>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setShown(100)}>
          Show the original
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShown(0)}>
          Show the edit
        </Button>
      </div>
    </div>
  );
}
