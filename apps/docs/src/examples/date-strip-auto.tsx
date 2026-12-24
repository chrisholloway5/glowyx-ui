"use client";

import { DateStrip } from "glowyx-ui";

export default function DateStripAuto() {
  return (
    <DateStrip
      aria-label="Day of delivery"
      days="auto"
      aligned={false}
      size="lg"
      defaultValue="2026-12-28"
      isDateDisabled={["2026-12-25", "2026-12-26"]}
      getDayDescription={(date) =>
        ["2026-12-25", "2026-12-26"].includes(date) ? "No deliveries on holidays" : undefined
      }
    />
  );
}
