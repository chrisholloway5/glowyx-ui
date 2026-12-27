"use client";

import { UptimeBar, type UptimeBarItem } from "glowyx-ui";
import { useState } from "react";

const checks: UptimeBarItem[] = Array.from({ length: 48 }, (_, i) => ({
  id: `${i}`,
  label: `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
  status: i === 30 || i === 31 ? "down" : i === 32 ? "degraded" : "up",
  value: i === 30 || i === 31 ? 30 : i === 32 ? 12 : null,
}));

export default function UptimeBarHours() {
  const [picked, setPicked] = useState<string | null>("30");
  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <UptimeBar
        label="Mail server, the last 24 hours"
        showLabel
        variant="solid"
        items={checks}
        visible={{ sm: 24, md: 48, lg: 48 }}
        startLabels={{ sm: "12 hours ago", md: "24 hours ago", lg: "24 hours ago" }}
        endLabel="Now"
        value={picked}
        onValueChange={setPicked}
        locale="en-US"
      />
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {picked ? `Selected check: ${checks[Number(picked)]?.label}` : "No check selected"}
      </p>
    </div>
  );
}
