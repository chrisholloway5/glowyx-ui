"use client";

import { AlarmStrip, useNow } from "glowyx-ui";

export default function AlarmStripCleared() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <AlarmStrip
      className="w-full max-w-md"
      sticky={false}
      alarms={[]}
      showCalm
      updatedAt={opened || undefined}
    />
  );
}
