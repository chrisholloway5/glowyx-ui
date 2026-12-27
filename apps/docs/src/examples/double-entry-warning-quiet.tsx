"use client";

import { Button, DoubleEntryWarning } from "glowyx-ui";
import { useState } from "react";

const matches = ["Lina Park", "Lina Parker", "L. Park", "Lina Park-Weber"].map((title) => ({
  id: title,
  title,
  alike: ["similar name"],
}));

export default function DoubleEntryWarningQuiet() {
  const [dismissed, setDismissed] = useState<readonly string[]>([]);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <DoubleEntryWarning
        matches={matches}
        dismissed={dismissed}
        onDismiss={(ids) => setDismissed((last) => [...last, ...ids])}
        locale="en-US"
      />
      {dismissed.length > 0 && <Button onClick={() => setDismissed([])}>Show them again</Button>}
    </div>
  );
}
