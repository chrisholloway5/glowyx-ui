"use client";

import { CheckboxTree } from "glowyx-ui";
import { useState } from "react";

const regions = [
  {
    value: "nordics",
    label: "Nordics",
    children: [
      { value: "denmark", label: "Denmark" },
      { value: "norway", label: "Norway" },
      { value: "sweden", label: "Sweden" },
    ],
  },
  {
    value: "benelux",
    label: "Benelux",
    children: [
      { value: "belgium", label: "Belgium" },
      { value: "netherlands", label: "Netherlands" },
    ],
  },
];

export default function CheckboxTreeReturns() {
  const [value, setValue] = useState(["nordics", "belgium"]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <CheckboxTree
        aria-label="Where you deliver"
        options={regions}
        returns="top"
        value={value}
        onValueChange={setValue}
        defaultExpanded={["benelux"]}
      />
      <p className="text-muted-foreground text-sm wrap-anywhere">
        Saved as {value.length > 0 ? value.join(", ") : "nothing"}
      </p>
    </div>
  );
}
