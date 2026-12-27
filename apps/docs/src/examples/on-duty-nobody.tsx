"use client";

import { OnDuty, useNow } from "glowyx-ui";

export default function OnDutyNobody() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <OnDuty
      className="w-full max-w-sm"
      duty={{ label: "Weekend support", now: null, until: opened + 840 * 60_000 }}
      locale="en-GB"
      timeZone="Europe/Lisbon"
    />
  );
}
