"use client";

import { addDays, CalendarHeatmap, formatDate } from "glowyx-ui";
import { useState } from "react";

const names = ["Import fails on large files", "Logo is cut off", "Export takes long"];
const people = ["Support", "Design", "Platform"];
/** The reports of each day: none on many, up to three on some. */
const reports = Array.from({ length: 120 }, (_, day) => ({
  date: addDays("2026-02-01", day),
  value: [0, 2, 1, 0, 3, 1, 0, 0][((day * day) % 31) % 8] ?? 0,
}));

export default function CalendarHeatmapSelectable() {
  const [day, setDay] = useState<string | null>("2026-05-25");
  const count = reports.find(({ date }) => date === day)?.value ?? 0;

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <CalendarHeatmap
        data={reports}
        size="lg"
        scale={{ thresholds: [1, 2, 3] }}
        valueLabel={{ one: "{value} report", other: "{value} reports" }}
        value={day}
        onValueChange={setDay}
        label="Reports each day"
        locale="en-GB"
      />
      <section aria-live="polite" className="min-h-28 rounded-lg border border-border p-4 text-sm">
        <h3 className="font-medium" suppressHydrationWarning>
          {day ? formatDate(day, { locale: "en-GB", dateStyle: "long" }) : "No day selected"}
        </h3>
        {day && count === 0 ? (
          <p className="mt-2 text-muted-foreground">Nothing was reported.</p>
        ) : null}
        <ul className="mt-2 flex flex-col gap-1.5">
          {names.slice(0, day ? count : 0).map((name, i) => (
            <li key={name} className="flex justify-between gap-4">
              <span>{name}</span>
              <span className="text-muted-foreground">{people[i]}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
