"use client";

import { ModelSettings } from "glowyx-ui";
import { useState } from "react";

export default function ModelSettingsBasic() {
  const [value, setValue] = useState<Record<string, unknown>>({ temperature: 0.4 });
  return (
    <div className="w-full max-w-sm space-y-6">
      <ModelSettings
        value={value}
        onValueChange={setValue}
        settings={[
          {
            id: "temperature",
            label: "Temperature",
            type: "range",
            min: 0,
            max: 2,
            step: 0.1,
            default: 1,
            description: "Low gives steady answers, high gives surprising ones.",
          },
          {
            id: "max_tokens",
            label: "Longest answer",
            type: "number",
            min: 1,
            max: 8192,
            step: 256,
            default: 2048,
            description: "In tokens. A token is about three quarters of an English word.",
          },
          {
            id: "stop",
            label: "Stop at",
            type: "words",
            max: 4,
            description: "The answer ends before any of these. Write a line break as \\n.",
          },
          {
            id: "stream",
            label: "Show the answer as it is written",
            type: "switch",
            default: true,
          },
        ]}
      />
      <pre className="wrap-anywhere whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-xs">
        {JSON.stringify(value)}
      </pre>
    </div>
  );
}
