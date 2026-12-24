"use client";

import { Field, FieldDescription, FieldLabel, NativeSelect, NativeSelectOption } from "glowyx-ui";
import { useState } from "react";

const branches = ["Harbour", "Old town", "Station", "University", "Airport", "Market hall"];

export default function NativeSelectMultiple() {
  const [chosen, setChosen] = useState(["Harbour", "Station"]);
  return (
    <Field name="branches" className="w-full max-w-sm">
      <FieldLabel>Branches</FieldLabel>
      <NativeSelect multiple rows={5} value={chosen} onValueChange={setChosen}>
        {branches.map((branch) => (
          <NativeSelectOption key={branch} value={branch}>
            {branch}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldDescription>
        {chosen.length} chosen. Hold Ctrl, or Cmd on a Mac, to choose several.
      </FieldDescription>
    </Field>
  );
}
