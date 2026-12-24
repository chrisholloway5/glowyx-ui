"use client";

import { Switch, VirtualList } from "glowyx-ui";
import { useEffect, useId, useState } from "react";

const steps = [
  "Checked out the branch",
  "Restored 1,204 packages from the cache",
  "Compiled the server",
  "Compiled 48 pages",
  "Ran 312 tests, all of them passed",
  "Uploaded the build",
];
const line = (id: number) => ({ id, text: steps[id % steps.length] });

export default function VirtualListNewestBelow() {
  const [lines, setLines] = useState(() => Array.from({ length: 2000 }, (_, id) => line(id)));
  const [running, setRunning] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLines((now) => [...now, line(now.length)]), 700);
    return () => clearInterval(timer);
  }, [running]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Switch id={id} checked={running} onCheckedChange={setRunning} />
        <label htmlFor={id}>Receive new lines</label>
      </div>
      <VirtualList
        items={lines}
        getKey={({ id }) => id}
        // Starts at the last line, and follows new ones until somebody scrolls up.
        anchor="end"
        estimate={24}
        label="Build log"
        className="h-72 rounded-lg border border-border bg-card font-mono text-xs"
      >
        {({ id, text }) => (
          <p className="flex gap-3 px-3 py-1 leading-4">
            <span className="w-10 shrink-0 text-end text-muted-foreground tabular-nums">
              {id + 1}
            </span>
            <span className="min-w-0 wrap-anywhere">{text}</span>
          </p>
        )}
      </VirtualList>
    </div>
  );
}
