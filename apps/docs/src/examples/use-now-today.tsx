"use client";

import { addDays, formatDate, startOfWeek, useToday } from "glowyx-ui";

const plans = [
  "Stocktake",
  "Deliveries",
  "Team lunch",
  "Window display",
  "Late opening",
  "Workshop",
  "Closed",
];

export default function UseNowToday() {
  const today = useToday();
  const monday = today === null ? null : startOfWeek(today, 1);
  return (
    <ol className="flex w-full max-w-sm flex-col gap-1 text-sm">
      {plans.map((plan, i) => {
        const date = monday === null ? null : addDays(monday, i);
        const isToday = date !== null && date === today;
        return (
          <li
            key={plan}
            aria-current={isToday ? "date" : undefined}
            className="flex items-baseline gap-4 rounded-md px-3 py-2 aria-[current]:bg-muted aria-[current]:font-medium"
          >
            <span className="w-14 shrink-0 tabular-nums">
              {date === null
                ? "–"
                : formatDate(date, {
                    locale: "en-GB",
                    parts: { weekday: "short", day: "numeric" },
                  })}
            </span>
            <span className="min-w-0">{plan}</span>
            {isToday ? <span className="ms-auto shrink-0">Today</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
