"use client";

import { type Alarm, AlarmStrip, useNow } from "glowyx-ui";
import { useState } from "react";

const all: Alarm[] = [
  { id: "1", title: "Door B left open", severity: "low", since: -25 },
  { id: "2", title: "Cold room above 8 degrees", severity: "high", since: -10 },
  {
    id: "3",
    title: "Smoke in the loading bay",
    severity: "critical",
    since: -3,
  },
];

export default function AlarmStripSeveral() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  const [seen, setSeen] = useState<string[]>([]);
  return (
    <AlarmStrip
      className="w-full max-w-md"
      sticky={false}
      alarms={all.map((alarm) => ({
        ...alarm,
        since: opened + Number(alarm.since) * 60_000,
        seenBy: seen.includes(alarm.id) ? "Ana" : undefined,
      }))}
      onSeen={(ids) => setSeen((before) => [...before, ...ids])}
      locale="en-GB"
      timeZone="UTC"
    />
  );
}
