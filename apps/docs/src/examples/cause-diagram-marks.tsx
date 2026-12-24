"use client";

import { CauseDiagram, type CauseGroup } from "glowyx-ui";
import { useState } from "react";

const causes: CauseGroup[] = [
  {
    id: "machine",
    label: "Machine",
    items: [
      { label: "Oven runs 12° too hot", mark: "confirmed" },
      { label: "Worn conveyor belt", mark: "ruled-out" },
    ],
  },
  {
    id: "material",
    label: "Material",
    items: [{ label: "New flour since May", mark: "likely" }, "Water hardness"],
  },
  {
    id: "method",
    label: "Method",
    items: [{ label: "Shorter resting time", mark: "ruled-out" }],
  },
  { id: "measurement", label: "Measurement", items: ["Thermometer not calibrated"] },
  { id: "people", label: "People", items: ["Night shift is short of one"] },
  { id: "surroundings", label: "Surroundings", items: [] },
];

export default function CauseDiagramMarks() {
  const [cause, setCause] = useState<string | null>("New flour since May");

  return (
    <div className="flex w-full flex-col gap-4">
      <CauseDiagram
        problem="Bread comes out burnt"
        causes={causes}
        value={cause}
        onValueChange={setCause}
      />
      <p className="text-muted-foreground text-sm">
        {cause ? `To look at next: ${cause}` : "Pick the cause to look at next."}
      </p>
    </div>
  );
}
