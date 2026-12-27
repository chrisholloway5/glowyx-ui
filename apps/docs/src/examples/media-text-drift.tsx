"use client";

import { Button, MediaText } from "glowyx-ui";
import { useState } from "react";

/** The rings of a tree, drawn here so that nothing has to be loaded. Yours is a file: image="/oak.jpg". */
const colors = ["#98502a", "#b36a36", "#a9602f", "#c07a3e"];
const rings = Array.from({ length: 34 }, (_, i) => {
  const ring = 34 - i;
  return `<ellipse cx="${760 - ring * 3}" cy="${620 + (ring % 3) * 6}" rx="${ring * 27}" ry="${ring * 24}" fill="${colors[i % 4]}"/>`;
});
const oak = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"><path fill="#98502a" d="M0 0h1200v700H0z"/>${rings.join("")}</svg>`,
)}`;

export default function MediaTextDrift() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
      <MediaText
        image={oak}
        motion="drift"
        paused={paused}
        render={<p />}
        className="font-black text-5xl leading-none tracking-tight sm:text-8xl"
      >
        Ninety rings, one table
      </MediaText>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
