"use client";

import {
  DatePresets,
  type DateRange,
  dateRangePresets,
  formatDateRange,
  resolveDatePreset,
  useToday,
} from "glowyx-ui";
import { useState } from "react";

const offered = ["today", "yesterday", "last-7-days", "last-30-days", "this-month", "last-month"];
const presets = dateRangePresets.filter(({ id }) => offered.includes(id));

export default function DatePresetsBasic() {
  const [chosen, setChosen] = useState<DateRange | null>(null);
  const today = useToday();
  // The last 7 days, until somebody chooses.
  const range = chosen ?? (today ? resolveDatePreset("last-7-days", today) : null);
  return (
    <div className="flex w-full max-w-md flex-col gap-4 sm:flex-row">
      <DatePresets presets={presets} value={range} onValueChange={setChosen} className="sm:w-40" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 rounded-lg border border-border p-4 text-sm">
        <h3 className="text-muted-foreground">Visitors</h3>
        <p className="min-h-5 font-medium" aria-live="polite">
          {range && formatDateRange(range, { locale: "en-GB" })}
        </p>
      </div>
    </div>
  );
}
