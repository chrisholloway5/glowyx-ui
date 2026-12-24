"use client";

import { AgentPlan, type AgentPlanTask, Button, Textarea } from "glowyx-ui";
import { useState } from "react";

const titles = [
  "Collect the figures of last month",
  "Compare them with the month before",
  "Draw the two charts",
  "Write the summary",
];

export default function AgentPlanBar() {
  const [done, setDone] = useState(1);
  const items = titles.map(
    (title, i): AgentPlanTask => ({
      id: title,
      title,
      status: i < done ? "done" : i === done ? "running" : "pending",
    }),
  );
  return (
    <div className="flex w-full max-w-md flex-col items-stretch">
      <div className="px-3">
        <AgentPlan variant="bar" label="Monthly report" items={items} />
      </div>
      <Textarea aria-label="Message" placeholder="Ask for something else meanwhile" />
      <Button
        size="sm"
        variant="outline"
        className="mt-3 self-start"
        onClick={() => setDone(done < titles.length ? done + 1 : 0)}
      >
        {done < titles.length ? "Finish this task" : "Start again"}
      </Button>
    </div>
  );
}
