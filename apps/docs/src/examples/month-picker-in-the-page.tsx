"use client";

import { MonthGrid } from "glowyx-ui";
import { useState } from "react";

const nights: Record<string, number> = {
  "2026-01": 41,
  "2026-02": 38,
  "2026-03": 66,
  "2026-04": 92,
  "2026-05": 118,
  "2026-06": 141,
  "2026-07": 186,
  "2026-08": 192,
  "2026-09": 127,
  "2026-10": 84,
  "2026-11": 45,
};

export default function MonthPickerInThePage() {
  const [month, setMonth] = useState<string | null>("2026-08");
  return (
    <div className="flex flex-col gap-4">
      <MonthGrid
        aria-label="Month"
        locale="en-GB"
        required
        min="2026-01"
        max="2026-12"
        value={month}
        onValueChange={setMonth}
        isDisabled={(value) => !(value in nights)}
        renderItem={(value) => nights[value]}
        getItemDescription={(value) =>
          value in nights ? `${nights[value]} nights` : "no nights booked"
        }
      />
      <p className="px-2 text-muted-foreground text-sm">Nights booked in each month of 2026.</p>
    </div>
  );
}
