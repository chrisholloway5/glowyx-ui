"use client";

import { Button, FieldHistory, type FieldHistoryEntry } from "glowyx-ui";
import { useState } from "react";

const start: FieldHistoryEntry[] = [
  { id: "2", value: "Offer sent", by: "Ana Ruiz", at: "2026-05-09T10:00:00Z" },
  { id: "1", value: "First call done", by: "Ben Ode", at: "2026-05-02T14:00:00Z" },
];

export default function FieldHistoryBringBack() {
  const [history, setHistory] = useState(start);
  return (
    <div className="flex flex-col items-start gap-2">
      <p>Status: {history[0]?.value}</p>
      <FieldHistory
        label="Status"
        locale="en-US"
        timeZone="UTC"
        load={async () => {
          await new Promise((done) => setTimeout(done, 600));
          return { entries: history };
        }}
        onRestore={async (id) => {
          await new Promise((done) => setTimeout(done, 600));
          const old = history.find((entry) => entry.id === id);
          if (!old) return;
          setHistory([
            { ...old, id: String(history.length + 1), at: new Date(), by: "You" },
            ...history,
          ]);
        }}
      >
        <Button variant="outline" size="sm">
          Earlier statuses
        </Button>
      </FieldHistory>
    </div>
  );
}
