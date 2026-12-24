"use client";

import { LoadMore } from "glowyx-ui";
import { useState } from "react";

const trips = [
  { to: "Lisbon", when: "12 May 2026", nights: 5 },
  { to: "Bergen", when: "28 March 2026", nights: 3 },
  { to: "Kyoto", when: "4 November 2025", nights: 12 },
  { to: "Turin", when: "19 September 2025", nights: 2 },
  { to: "Porto", when: "7 July 2025", nights: 6 },
  { to: "Gdansk", when: "30 April 2025", nights: 3 },
  { to: "Seville", when: "14 February 2025", nights: 4 },
  { to: "Reykjavik", when: "2 December 2024", nights: 5 },
];

/** Stands for your server. */
async function fetchTrips(from: number) {
  await new Promise((done) => setTimeout(done, 900));
  return trips.slice(from, from + 3);
}

export default function LoadMoreBasic() {
  const [shown, setShown] = useState(trips.slice(0, 3));
  return (
    <div className="w-full max-w-sm">
      <ul className="divide-y divide-border">
        {shown.map(({ to, when, nights }) => (
          <li key={to} className="flex items-baseline justify-between gap-4 py-3">
            <span className="font-medium">{to}</span>
            <span className="text-end text-muted-foreground text-sm">
              {when}, {nights} nights
            </span>
          </li>
        ))}
      </ul>
      <LoadMore
        hasMore={shown.length < trips.length}
        loaded={shown.length}
        total={trips.length}
        onLoadMore={async () => {
          const next = await fetchTrips(shown.length);
          setShown((shown) => [...shown, ...next]);
        }}
      />
    </div>
  );
}
