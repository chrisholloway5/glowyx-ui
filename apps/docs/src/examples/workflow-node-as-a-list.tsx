"use client";

import { WorkflowNode } from "glowyx-ui";
import { Mail, PenLine, Search, Split } from "lucide-react";
import { useState } from "react";

const steps = [
  { title: "New email", kind: "Trigger", tone: "primary", icon: <Mail /> },
  { title: "Ask a model", kind: "Model", tone: "chart-3", icon: <PenLine /> },
  { title: "Search the web", kind: "Tool", tone: "chart-4", icon: <Search /> },
  { title: "Divide the flow", kind: "Condition", tone: "chart-2", icon: <Split /> },
] as const;

export default function WorkflowNodeAsAList() {
  const [last, setLast] = useState<string>();

  return (
    <div className="flex flex-col items-center gap-4">
      <ul aria-label="Steps to add" className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step.title}>
            <WorkflowNode
              {...step}
              size="sm"
              render={<button type="button" onClick={() => setLast(step.title)} />}
            />
          </li>
        ))}
      </ul>
      <output className="text-muted-foreground text-sm">
        {last ? `Added: ${last}` : "Press a step to add it."}
      </output>
    </div>
  );
}
