"use client";

import {
  formatDate,
  formatTimeOfDay,
  minutesToTime,
  TimeGrid,
  TimeGridColumn,
  TimeGridHeader,
} from "glowyx-ui";
import { useState } from "react";

const days = ["2027-05-10", "2027-05-11", "2027-05-12", "2027-05-13", "2027-05-14"];

export default function TimeGridPick() {
  const [picked, setPicked] = useState<{ columnId: string; from: number; to: number } | null>(null);
  const time = (minutes: number) => formatTimeOfDay(minutesToTime(minutes), { locale: "en-GB" });
  return (
    <div className="flex w-full flex-col gap-3">
      <p id="pick-hint" className="text-muted-foreground text-sm">
        Press a slot for half an hour, or drag over several. With the keyboard, hold Shift and press
        the arrow keys, then Enter.
      </p>
      <TimeGrid
        aria-label="Book the darkroom"
        aria-describedby="pick-hint"
        locale="en-GB"
        columns={days.map((date) => ({ id: date, date }))}
        startHour={9}
        endHour={17}
        scrollTo="09:00"
        className="h-96"
        selected={picked}
        onSlotPress={(columnId, from) => setPicked({ columnId, from, to: from + 30 })}
        onSlotRange={(columnId, from, to) => setPicked({ columnId, from, to })}
      >
        <TimeGridHeader />
        {days.map((date) => (
          <TimeGridColumn key={date} columnId={date} />
        ))}
      </TimeGrid>
      <p role="status" className="font-medium text-sm">
        {picked
          ? `${formatDate(picked.columnId, { locale: "en-GB", dateStyle: "full" })}, ${time(picked.from)} to ${time(picked.to)}`
          : "Nothing picked yet"}
      </p>
    </div>
  );
}
