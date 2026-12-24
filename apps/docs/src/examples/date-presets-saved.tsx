"use client";

import {
  DatePresets,
  dateRangePresets,
  formatDateRange,
  resolveDatePreset,
  useToday,
} from "glowyx-ui";
import { useState } from "react";

const offered = ["last-7-days", "this-month", "last-month", "this-quarter"];
const presets = dateRangePresets.filter(({ id }) => offered.includes(id));

export default function DatePresetsSaved() {
  // The report keeps the id. Its dates are worked out each time somebody opens it.
  const [saved, setSaved] = useState("this-month");
  const today = useToday();
  const range = today && resolveDatePreset(saved, today, { weekStartsOn: 1 });
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-lg border border-border p-4">
      <div className="px-3 text-sm">
        <h3 className="font-medium">Report by email</h3>
        <p className="min-h-5 text-muted-foreground">
          {range && formatDateRange(range, { locale: "en-GB" })}
        </p>
      </div>
      <DatePresets
        presets={presets}
        weekStartsOn={1}
        value={range || null}
        preset={saved}
        onValueChange={(_, preset) => setSaved(preset.id)}
      />
    </div>
  );
}
