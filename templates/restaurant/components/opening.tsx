"use client";

import { cn } from "cn";
import { OpeningHours, OpeningHoursStatus, OpeningHoursTable } from "glowyx-ui";
import { hours, money } from "@/content/house";

/** "Open, closes at 23:00", by the clock of the house. */
export function OpenNow({ className }: { className?: string }) {
  return (
    <OpeningHours hours={hours} locale={money.locale} className={cn("w-auto", className)}>
      <OpeningHoursStatus className="whitespace-normal text-foreground" />
    </OpeningHours>
  );
}

/** The hours of the week, with what is different in the next seven days. */
export function HoursTable({ className }: { className?: string }) {
  return (
    <OpeningHours hours={hours} locale={money.locale} weekStartsOn={1} className={className}>
      <OpeningHoursTable />
    </OpeningHours>
  );
}
