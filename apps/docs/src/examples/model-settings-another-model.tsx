"use client";

import {
  type ModelSettingEntry,
  ModelSettings,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

const temperature = {
  id: "temperature",
  label: "Temperature",
  type: "range",
  min: 0,
  step: 0.1,
  default: 1,
} as const;

// What each of your models takes. Names and limits differ from one to the next.
const models: Record<string, ModelSettingEntry[]> = {
  large: [
    { ...temperature, max: 2 },
    {
      id: "seed",
      label: "Seed",
      type: "number",
      min: 0,
      description: "The same seed, the same answer.",
    },
  ],
  small: [{ ...temperature, max: 1 }],
  thinking: [
    { ...temperature, max: 1, unavailable: "Fixed at 1 while this model thinks." },
    { id: "budget", label: "Room to think", type: "number", min: 1024, step: 1024, default: 4096 },
  ],
};

export default function ModelSettingsAnotherModel() {
  const [model, setModel] = useState("small");
  const [value, setValue] = useState<Record<string, unknown>>({ temperature: 1.6, seed: 7 });
  return (
    <div className="w-full max-w-sm space-y-5">
      <SegmentedControl
        aria-label="Model"
        value={model}
        onValueChange={(next) => setModel(next as string)}
      >
        <SegmentedControlItem value="large">Large</SegmentedControlItem>
        <SegmentedControlItem value="small">Small</SegmentedControlItem>
        <SegmentedControlItem value="thinking">Thinking</SegmentedControlItem>
      </SegmentedControl>
      <ModelSettings settings={models[model] ?? []} value={value} onValueChange={setValue} />
      <p className="font-mono text-muted-foreground text-xs">Sent: {JSON.stringify(value)}</p>
    </div>
  );
}
