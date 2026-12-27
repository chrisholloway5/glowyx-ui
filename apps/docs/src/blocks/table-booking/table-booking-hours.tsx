"use client";

import { type InstantLike, OpeningHours, OpeningHoursTable, type WeeklyHours } from "glowyx-ui";
import { labels as ourLabels } from "./table-booking-data";

/** The hours of the week. Some of their words are functions, which only a part that runs in the browser can hand on. */
export function TableBookingHours({
  hours,
  at,
  locale,
  labels: ownLabels,
}: {
  hours: WeeklyHours;
  at: InstantLike | null;
  locale: string;
  labels: Partial<typeof ourLabels> | undefined;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <OpeningHours
      size="sm"
      weekStartsOn={1}
      {...{ hours, locale }}
      labels={labels.table}
      {...(at !== null && { at })}
      className="max-w-none"
    >
      <OpeningHoursTable aria-label={labels.hours} />
    </OpeningHours>
  );
}
