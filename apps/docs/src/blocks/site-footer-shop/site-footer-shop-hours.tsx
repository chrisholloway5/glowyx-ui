"use client";

import { OpeningHours, OpeningHoursStatus, OpeningHoursTable, type WeeklyHours } from "glowyx-ui";
import { labels as ourLabels } from "./site-footer-shop-data";

export interface HelpHoursProps {
  hours: WeeklyHours;
  locale: string;
  labels?: Partial<(typeof ourLabels)["hours"]> | undefined;
}

/** Whether somebody is there now, which only the browser's clock knows, and the hours of the week. */
export const HelpHours = ({ hours, locale, labels }: HelpHoursProps) => (
  <OpeningHours
    hours={hours}
    locale={locale}
    labels={{ ...ourLabels.hours, ...labels }}
    size="sm"
    className="max-w-none"
  >
    {/* Nobody at the end of a page waits to hear that the phone is about to close. */}
    <OpeningHoursStatus announce={false} />
    {/* With large text on a small phone "9:00 to 17:00" takes two lines. */}
    <OpeningHoursTable className="@max-3xs/foot:[&_[data-slot=opening-hours-span]]:whitespace-normal" />
  </OpeningHours>
);
