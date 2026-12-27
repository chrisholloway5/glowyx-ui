"use client";

import { OnDuty, useNow } from "glowyx-ui";

export default function OnDutyBasic() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <OnDuty
      className="w-full max-w-sm"
      duty={{
        label: "Night desk",
        now: { id: "ana", name: "Ana Silva", role: "Duty nurse", phone: "+351 21 000 0000" },
        until: opened + 240 * 60_000,
        next: { person: { id: "ben", name: "Ben Okafor" }, from: opened + 240 * 60_000 },
      }}
      locale="en-GB"
      timeZone="Europe/Lisbon"
    />
  );
}
