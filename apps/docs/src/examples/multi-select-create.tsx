"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
} from "glowyx-ui";

const labels = ["Bug", "Documentation", "Good first issue", "Help wanted", "Question"];

/** Stands in for your server. */
async function saveLabel(name: string) {
  await new Promise((done) => setTimeout(done, 900));
  return name;
}

export default function MultiSelectCreate() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Labels</FieldLabel>
      <MultiSelect items={labels} defaultValue={["Bug"]} creatable onCreate={saveLabel}>
        <MultiSelectField />
        <MultiSelectContent />
      </MultiSelect>
      <FieldDescription>Type a new name to add a label.</FieldDescription>
    </Field>
  );
}
