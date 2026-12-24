"use client";

import { Calendar } from "glowyx-ui";
import { useState } from "react";

export default function CalendarBasic() {
  const [day, setDay] = useState<string | null>("2026-12-24");
  return <Calendar aria-label="Day of delivery" value={day} onValueChange={setDay} />;
}
