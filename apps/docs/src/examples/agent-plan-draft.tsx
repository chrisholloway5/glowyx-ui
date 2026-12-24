"use client";

import { AgentPlan, type AgentPlanStatus, type AgentPlanTask } from "glowyx-ui";
import { useState } from "react";

const suggested: AgentPlanTask[] = [
  { id: "find", title: "Find three halls for 80 people", status: "pending" },
  { id: "ask", title: "Ask each for a price", status: "pending" },
  { id: "compare", title: "Compare them in a table", status: "pending" },
  { id: "book", title: "Book the best one", status: "pending" },
];

export default function AgentPlanDraft() {
  const [items, setItems] = useState<readonly AgentPlanTask[]>(suggested);
  const [status, setStatus] = useState<AgentPlanStatus>("draft");
  return (
    <AgentPlan
      label="Summer party"
      status={status}
      editable
      items={items}
      onItemsChange={setItems}
      onApprove={(tasks) => {
        // Your agent would begin here. This one only takes up the first task.
        setItems(tasks.map((task, i) => (i === 0 ? { ...task, status: "running" } : task)));
        setStatus("running");
      }}
      className="max-w-md"
    />
  );
}
