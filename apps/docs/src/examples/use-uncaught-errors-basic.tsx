"use client";

import { Button, type UncaughtError, useUncaughtErrors } from "glowyx-ui";
import { useState } from "react";

const buttons = [
  {
    name: "In a click",
    press: () => {
      throw new Error("The basket is empty.");
    },
  },
  {
    name: "In a promise",
    press: () => {
      Promise.reject(new Error("The save failed."));
    },
  },
  {
    name: "A hundred times",
    press: () => {
      for (let i = 0; i < 100; i += 1) {
        setTimeout(() => {
          throw new Error("The chart couldn't be drawn.");
        }, i * 5);
      }
    },
  },
];

export default function UseUncaughtErrorsBasic() {
  const [reports, setReports] = useState<UncaughtError[]>([]);
  // Yours would go to your server.
  useUncaughtErrors((error) => setReports((before) => [...before, error]));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {buttons.map(({ name, press }) => (
          <Button key={name} variant="outline" onClick={press}>
            {name}
          </Button>
        ))}
      </div>
      <div
        role="log"
        aria-label="Reports"
        className="min-h-24 rounded-md bg-muted p-3 text-sm forced-colors:border"
      >
        {reports.length === 0 && <p className="text-muted-foreground">No reports yet.</p>}
        {reports.map(({ message, kind, count }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a list that only grows
          <p key={i}>
            {message} <span className="text-muted-foreground">({`${kind}, ${count}×`})</span>
          </p>
        ))}
      </div>
    </div>
  );
}
