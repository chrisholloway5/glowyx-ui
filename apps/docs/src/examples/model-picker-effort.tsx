"use client";

import {
  ModelPicker,
  ModelPickerContent,
  ModelPickerEffort,
  ModelPickerList,
  ModelPickerSearch,
  ModelPickerTrigger,
} from "glowyx-ui";
import { useState } from "react";

const models = [
  { id: "harbour-large", name: "Harbour Large", description: "Hard problems, step by step" },
  { id: "nova-3", name: "Nova 3", description: "For most questions" },
  { id: "nova-3-mini", name: "Nova 3 Mini", description: "Answers without thinking first" },
];

const levels = [
  { value: "low", label: "Low", description: "Answers in a few seconds." },
  { value: "medium", label: "Medium", description: "Thinks for up to half a minute." },
  { value: "high", label: "High", description: "Takes minutes, and checks its own work." },
];

export default function ModelPickerWithEffort() {
  const [model, setModel] = useState<string | null>("harbour-large");
  const [effort, setEffort] = useState("medium");
  return (
    <ModelPicker models={models} value={model} onValueChange={setModel}>
      <ModelPickerTrigger variant="outline" />
      <ModelPickerContent>
        <ModelPickerSearch />
        <ModelPickerList />
        <ModelPickerEffort
          levels={({ id }) => (id === "nova-3-mini" ? undefined : levels)}
          value={effort}
          onValueChange={setEffort}
        />
      </ModelPickerContent>
    </ModelPicker>
  );
}
