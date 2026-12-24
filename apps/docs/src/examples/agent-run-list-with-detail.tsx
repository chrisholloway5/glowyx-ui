"use client";

import {
  AgentRun,
  AgentRunActions,
  AgentRunList,
  AgentRunStatus,
  Button,
  type RunStatus,
} from "glowyx-ui";
import { useState } from "react";

interface Run {
  id: string;
  title: string;
  status: RunStatus;
  line: string;
  steps: string[];
}

const start: Run[] = [
  {
    id: "calls",
    title: "Sum up last week's calls",
    status: "running",
    line: "Listens to the fourth of nine",
    steps: ["Found nine calls", "Wrote down three of them"],
  },
  {
    id: "stock",
    title: "Order what runs low",
    status: "waiting",
    line: "Order 40 boxes of tape for €86?",
    steps: ["Counted 214 articles", "Found three that run low", "Asked two shops for a price"],
  },
  {
    id: "menu",
    title: "Put the new menu online",
    status: "done",
    line: "Online since this morning",
    steps: ["Read the picture of the menu", "Changed 31 dishes", "Put the page online"],
  },
];

export default function AgentRunListWithDetail() {
  const [runs, setRuns] = useState(start);
  const [open, setOpen] = useState("stock");
  const run = runs.find(({ id }) => id === open);

  const change = (id: string, next: Partial<Run>) =>
    setRuns((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  /** Your server says when it has stopped. Here that takes a second. */
  const stop = (id: string) =>
    setTimeout(() => change(id, { status: "stopped", line: "Stopped by you" }), 1000);

  return (
    <div className="grid w-full max-w-4xl gap-6 md:grid-cols-2">
      <AgentRunList label="Agents" size="sm" value={open} onValueChange={setOpen}>
        {runs.map(({ id, title, status, line }) => (
          <AgentRun key={id} value={id} title={title} status={status} activity={line} result={line}>
            <AgentRunActions
              onStop={() => stop(id)}
              onRetry={() => change(id, { status: "running", line: "Begins again" })}
            />
          </AgentRun>
        ))}
      </AgentRunList>
      {run && (
        <section aria-label={run.title} className="flex min-w-0 flex-col items-start gap-3">
          <h3 className="font-semibold text-lg">{run.title}</h3>
          <AgentRunStatus status={run.status} />
          <ol className="list-decimal ps-5 text-muted-foreground text-sm">
            {run.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {run.status === "waiting" && (
            <Button
              size="sm"
              onClick={() => change(run.id, { status: "done", line: "40 boxes come on Friday" })}
            >
              Order them
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
