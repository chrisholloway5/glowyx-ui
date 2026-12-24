"use client";

import { LocalTime, WeekCalendar } from "glowyx-ui";
import { useState } from "react";

export default function WeekPickerAmerican() {
  const [week, setWeek] = useState<{ start: string; end: string } | null>({
    start: "2026-12-20",
    end: "2026-12-26",
  });
  return (
    <div className="flex flex-col gap-3">
      <WeekCalendar
        aria-label="Payroll week"
        numbering="locale"
        locale="en-US"
        value={week}
        onValueChange={setWeek}
      />
      <p className="px-2 text-muted-foreground text-sm">
        {week ? (
          <>
            Pays for <LocalTime start={week.start} end={week.end} locale="en-US" />
          </>
        ) : (
          "No week chosen"
        )}
      </p>
    </div>
  );
}
