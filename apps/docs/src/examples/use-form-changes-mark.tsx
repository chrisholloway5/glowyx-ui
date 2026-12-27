"use client";

import { Badge, Field, FieldLabel, Input, useFormChanges } from "glowyx-ui";
import { useRef } from "react";

const fields = [
  { name: "street", label: "Street", value: "12 Harbour Road" },
  { name: "town", label: "Town", value: "Brighton" },
  { name: "postcode", label: "Postcode", value: "BN1 4GH" },
];

export default function UseFormChangesMark() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);

  return (
    <form ref={form} className="flex w-full max-w-sm flex-col gap-4">
      {fields.map(({ name, label, value }) => (
        <Field key={name} name={name}>
          <div className="flex min-h-6 items-center justify-between">
            <FieldLabel>{label}</FieldLabel>
            {changed.includes(name) && <Badge variant="secondary">Changed</Badge>}
          </div>
          <Input defaultValue={value} />
        </Field>
      ))}
    </form>
  );
}
