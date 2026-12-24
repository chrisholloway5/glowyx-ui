"use client";

import { type DateRange, RangeCalendar } from "glowyx-ui";
import { useState } from "react";

export default function RangeCalendarBasic() {
  const [stay, setStay] = useState<DateRange | null>({ start: "2027-03-18", end: "2027-03-23" });
  return <RangeCalendar aria-label="Your stay" value={stay} onValueChange={setStay} showSummary />;
}
