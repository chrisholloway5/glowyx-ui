"use client";

import { JourneyMap } from "glowyx-ui";
import { useState } from "react";

const tasks: Record<string, string[]> = {
  hear: ["Write down where new members have heard of us"],
  try: ["Shorten the form to three questions", "Show the open places for each day"],
  join: ["Send the bill a week later", "Name one person whom they can ask"],
};

export default function JourneyMapSelect() {
  const [stage, setStage] = useState<string | null>("try");
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <JourneyMap
        stages={[
          { id: "hear", label: "Hears of us" },
          { id: "try", label: "Tries a class" },
          { id: "join", label: "Joins" },
        ]}
        lanes={[
          {
            id: "does",
            label: "Does",
            cells: {
              hear: "Sees a poster at the baker's",
              try: "Comes on a Tuesday, straight from work",
              join: "Signs up at the desk",
            },
          },
        ]}
        mood={{
          points: [
            { stage: "hear", value: 0 },
            { stage: "try", value: -1, note: "All mats were taken" },
            { stage: "join", value: 1 },
          ],
        }}
        value={stage}
        onValueChange={setStage}
        label="Becoming a member"
      />
      <div aria-live="polite" className="rounded-lg border border-border p-4 text-sm">
        {stage ? (
          <ul className="list-disc ps-4">
            {tasks[stage]?.map((task) => (
              <li key={task}>{task}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Pick a stage to see what we do about it.</p>
        )}
      </div>
    </div>
  );
}
