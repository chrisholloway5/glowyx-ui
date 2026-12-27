"use client";

import { type Alarm, AlarmStrip, Button, useNow } from "glowyx-ui";
import { useState } from "react";

const first: Alarm = {
  id: "1",
  title: "Pump 3 stopped",
  severity: "critical",
  source: "Pump house",
  since: 0,
};

export default function AlarmStripBasic() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  const [seenBy, setSeenBy] = useState<string>();
  const alarm = { ...first, since: opened - 5 * 60_000, seenBy };
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <AlarmStrip
        className="w-full"
        sticky={false}
        alarms={[alarm]}
        onSeen={() => setSeenBy("you")}
        locale="en-GB"
        timeZone="UTC"
      />
      {seenBy && <Button onClick={() => setSeenBy(undefined)}>Raise it again</Button>}
    </div>
  );
}
