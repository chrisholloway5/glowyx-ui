"use client";

import { Countdown } from "glowyx-ui";

// Midnight where the reader is.
const newYear = new Date(new Date().getFullYear() + 1, 0, 1);

export default function CountdownNewYear() {
  return (
    <div className="flex flex-col items-center gap-4">
      <p id="new-year" className="font-medium">
        Until the new year
      </p>
      <Countdown to={newYear} variant="tiles" aria-labelledby="new-year" />
    </div>
  );
}
