"use client";

import { addDays, matchesDate, type PeriodDates, PeriodStepper, periodRange } from "glowyx-ui";
import { useState } from "react";

const holidays = ["2026-12-25", "2027-01-01"];

/** Stands for what your server knows: seven and a half hours on every working day. */
function hoursIn({ start, end }: PeriodDates) {
  let hours = 0;
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const isWeekend = [0, 6].includes(new Date(day).getUTCDay());
    if (!isWeekend && !matchesDate(day, holidays)) hours += 7.5;
  }
  return hours;
}

export default function PeriodStepperTimesheet() {
  const [dates, setDates] = useState<PeriodDates>(() => periodRange("2026-W52"));
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      {/* Five quick presses load once. */}
      <PeriodStepper
        locale="en-GB"
        units={["day", "week", "month"]}
        defaultUnit="week"
        defaultValue="2026-W52"
        onValueCommitted={(_, dates) => setDates(dates)}
      />
      <p className="text-muted-foreground text-sm">
        Hours booked: <span className="font-medium text-foreground">{hoursIn(dates)}</span>
      </p>
    </div>
  );
}
