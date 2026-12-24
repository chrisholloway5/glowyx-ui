"use client";

import { useTextFit } from "glowyx-ui";

export default function UseTextFitBox() {
  const { ref, boxRef, fontSize } = useTextFit({ by: "box", min: 14, max: 64, lines: 4 });

  return (
    <blockquote
      ref={boxRef}
      className="flex h-56 w-full max-w-sm items-center rounded-xl bg-muted p-6"
    >
      <p ref={ref} style={{ fontSize }} className="w-full font-medium leading-tight">
        Measure twice, plant once, and water on the day before the rain.
      </p>
    </blockquote>
  );
}
