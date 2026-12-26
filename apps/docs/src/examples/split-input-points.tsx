"use client";

import { Field, FieldDescription, FieldLabel, SplitInput } from "glowyx-ui";

const wishes = [
  { value: "search", label: "A faster search" },
  { value: "offline", label: "Work without a connection" },
  { value: "calendar", label: "A calendar view" },
  { value: "export", label: "Export to a spreadsheet" },
  { value: "dark", label: "A dark mode" },
];

export default function SplitInputPoints() {
  return (
    <Field name="wishes" className="w-full max-w-md">
      <FieldLabel>What should we build next?</FieldLabel>
      <FieldDescription>Give 100 points to the wishes you care about.</FieldDescription>
      <SplitInput
        items={wishes}
        control="field"
        format={{ style: "decimal" }}
        labels={{ left: (points) => `${points} points left` }}
      />
    </Field>
  );
}
