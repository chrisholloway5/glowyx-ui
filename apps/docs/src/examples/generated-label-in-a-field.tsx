"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  GeneratedLabel,
  GeneratedSurface,
  Input,
} from "glowyx-ui";
import { useState } from "react";

const suggestion = "Water damage, ground floor";

export default function GeneratedLabelInAField() {
  const [title, setTitle] = useState(suggestion);
  const state = title === suggestion ? "generated" : "edited";
  return (
    <Field className="w-full max-w-sm">
      {/* Beside the label and not in it, so that the field's name stays "Title". */}
      <div className="flex items-center gap-2">
        <FieldLabel>Title</FieldLabel>
        <GeneratedLabel size="sm" state={state} onRevert={() => setTitle(suggestion)} />
      </div>
      <GeneratedSurface
        state={state}
        render={<Input value={title} onChange={(event) => setTitle(event.target.value)} />}
      />
      <FieldDescription>Suggested from your three photos. Change it as you like.</FieldDescription>
    </Field>
  );
}
