"use client";

import { RelativeTime, useNow } from "glowyx-ui";

const HOUR = 3_600_000;

export default function RelativeTimeTooltip() {
  const opened = useNow({ paused: true });
  return (
    <p className="text-sm">
      Last backup:{" "}
      <RelativeTime
        value={opened === null ? null : opened - 9 * HOUR}
        tooltip
        className="font-medium"
      />
    </p>
  );
}
