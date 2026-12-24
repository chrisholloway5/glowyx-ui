"use client";

import { Field, FieldLabel, Fieldset, FieldsetLegend, Input, useFocusWithin } from "glowyx-ui";
import { useId, useRef, useState } from "react";

const parts = [
  { id: "day", label: "Day", complete: "bday-day", length: 2 },
  { id: "month", label: "Month", complete: "bday-month", length: 2 },
  { id: "year", label: "Year", complete: "bday-year", length: 4 },
];

export default function UseFocusWithinBasic() {
  const [date, setDate] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const group = useRef<HTMLFieldSetElement>(null);
  const message = useId();
  // Not at the first step from Day to Month, but once the person has left all three.
  const within = useFocusWithin(group, { onLeave: () => setChecked(true) });

  const missing = checked ? parts.filter(({ id }) => !date[id]) : [];

  return (
    <Fieldset
      ref={group}
      className={`w-full max-w-sm rounded-lg border p-4 transition-colors motion-reduce:transition-none ${
        within ? "border-primary" : "border-border"
      }`}
    >
      <FieldsetLegend>Date of birth</FieldsetLegend>
      <div className="grid grid-cols-3 gap-3">
        {parts.map(({ id, label, complete, length }) => (
          <Field key={id} invalid={missing.some((part) => part.id === id)}>
            <FieldLabel>{label}</FieldLabel>
            <Input
              inputMode="numeric"
              autoComplete={complete}
              maxLength={length}
              aria-describedby={message}
              value={date[id] ?? ""}
              onValueChange={(value) => setDate({ ...date, [id]: value })}
            />
          </Field>
        ))}
      </div>
      <p id={message} role="status" className="min-h-5 text-destructive text-sm">
        {missing.length > 0 &&
          `Please add the ${missing.map(({ label }) => label.toLowerCase()).join(" and the ")}.`}
      </p>
    </Fieldset>
  );
}
