"use client";

import { Countdown } from "glowyx-ui";

const day = 24 * 60 * 60 * 1000;
// Yours come from the server.
const sale = { start: Date.now() - 3.2 * day, end: Date.now() + 6.4 * day };

export default function CountdownRing() {
  return (
    <div className="flex flex-col items-center gap-4">
      <p id="winter-sale" className="font-medium">
        The winter sale ends in
      </p>
      <Countdown
        variant="ring"
        from={sale.start}
        to={sale.end}
        units={["day", "hour", "minute"]}
        aria-labelledby="winter-sale"
      />
    </div>
  );
}
