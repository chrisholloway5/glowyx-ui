"use client";

import { WeekPicker, WeekPickerContent, WeekPickerTrigger } from "glowyx-ui";
import { useState } from "react";

export default function WeekPickerBasic() {
  const [week, setWeek] = useState<string | null>("2026-W52");
  return (
    <WeekPicker value={week} onValueChange={setWeek} className="max-w-xs">
      <WeekPickerTrigger aria-label="Week of the timesheet" suppressHydrationWarning />
      <WeekPickerContent />
    </WeekPicker>
  );
}
