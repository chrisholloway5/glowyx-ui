"use client";

import { DateTextInput, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

/** The 25th, of this month or the next. */
function readPayday(text: string, { today }: { today: string }) {
  if (text.trim().toLowerCase() !== "payday") return null;
  const [year = 0, month = 0, day = 0] = today.split("-").map(Number);
  const next = new Date(Date.UTC(year, day > 25 ? month : month - 1, 25));
  return next.toISOString().slice(0, 10);
}

export default function DateTextInputOwnWords() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <Field>
        <FieldLabel>Transfer on</FieldLabel>
        <DateTextInput
          locale="en-GB"
          suggestions={false}
          parse={readPayday}
          labels={{ example: (_, day) => `Try payday or ${day}` }}
          value={value}
          onValueChange={setValue}
        />
      </Field>
      <p className="text-muted-foreground text-sm">
        Saved as <code className="text-foreground">{value ?? "null"}</code>
      </p>
    </div>
  );
}
