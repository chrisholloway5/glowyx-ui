"use client";

import { PullToRefresh } from "glowyx-ui";
import { useState } from "react";

const departures = [
  "Oakfield, platform 2",
  "Harbour, platform 1",
  "Northgate, platform 4",
  "Airport, platform 3",
  "Mill Lane, platform 2",
  "Old Town, platform 1",
  "Riverside, platform 4",
  "Hillcrest, platform 3",
];

export default function PullToRefreshInABox() {
  const [first, setFirst] = useState(0);

  async function fetchDepartures() {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setFirst((first) => (first + 1) % departures.length);
  }

  return (
    <section
      aria-label="Departures"
      className="h-72 w-full max-w-sm overflow-y-auto rounded-xl border border-border bg-card p-3"
    >
      <PullToRefresh onRefresh={fetchDepartures} button="always">
        <ol className="divide-y divide-border">
          {departures.map((_, i) => {
            const departure = departures[(first + i) % departures.length];
            return (
              <li key={departure} className="px-2 py-3 text-sm">
                {departure}
              </li>
            );
          })}
        </ol>
      </PullToRefresh>
    </section>
  );
}
