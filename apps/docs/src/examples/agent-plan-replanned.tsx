"use client";

import { AgentPlan, type AgentPlanTask, Button } from "glowyx-ui";
import { useState } from "react";

/** What the agent sends each time. It never says what it has left out. */
const plans: AgentPlanTask[][] = [
  [
    { id: "log", title: "Read the error log", status: "running" },
    { id: "cache", title: "Empty the cache", status: "pending" },
    { id: "restart", title: "Restart the server", status: "pending" },
  ],
  [
    { id: "log", title: "Read the error log", status: "done", note: "The disk is full" },
    { id: "disk", title: "Delete old backups", status: "running" },
    { id: "restart", title: "Restart the server", status: "pending" },
  ],
  [
    { id: "log", title: "Read the error log", status: "running", note: "One error is left" },
    { id: "disk", title: "Delete old backups", status: "done" },
    { id: "restart", title: "Restart the server", status: "done" },
  ],
];

export default function AgentPlanReplanned() {
  const [count, setCount] = useState(0);
  const step = count % plans.length;
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <AgentPlan
        // Another key is another plan: it begins without what was skipped in the last one.
        key={count - step}
        label="Bring the shop back"
        items={plans[step]}
      />
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setCount(count + 1)}
      >
        {step < plans.length - 1 ? "Let it plan again" : "Start again"}
      </Button>
    </div>
  );
}
