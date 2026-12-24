"use client";

import { formatTimeOfDay, toWallTime, useNow } from "glowyx-ui";

const offices = [
  { city: "Lisbon", timeZone: "Europe/Lisbon" },
  { city: "Nairobi", timeZone: "Africa/Nairobi" },
  { city: "Wellington", timeZone: "Pacific/Auckland" },
];

export default function UseNowClock() {
  const now = useNow({ every: "minute" });
  return (
    <dl className="w-full max-w-xs divide-y divide-border text-sm">
      {offices.map(({ city, timeZone }) => (
        <div key={city} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{city}</dt>
          <dd className="font-semibold text-xl tabular-nums">
            {now === null
              ? "--:--"
              : formatTimeOfDay(toWallTime(now, timeZone), { locale: "en-GB" })}
          </dd>
        </div>
      ))}
    </dl>
  );
}
