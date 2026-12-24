"use client";

import { PyramidDiagram } from "glowyx-ui";
import { useState } from "react";

const goals = [
  { id: "vision", label: "Vision", text: "Every small shop sells online." },
  { id: "strategy", label: "Strategy", text: "Make the first sale possible within a day." },
  { id: "projects", label: "Projects", text: "A shorter sign-up and a ready-made shop." },
  { id: "tasks", label: "Tasks", text: "What the teams do this week." },
];

export default function PyramidDiagramSelectable() {
  const [goal, setGoal] = useState<string | null>("strategy");
  const picked = goals.find(({ id }) => id === goal);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <PyramidDiagram
        layers={goals}
        value={goal}
        onValueChange={setGoal}
        label="From vision to tasks"
      />
      <p className="text-muted-foreground text-sm">
        {picked ? picked.text : "Pick a layer to read more."}
      </p>
    </div>
  );
}
