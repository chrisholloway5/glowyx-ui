"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldLabel,
  type FormFieldSpec,
  IconButton,
  Input,
  SchemaForm,
} from "glowyx-ui";
import { Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";

const kinds = { text: "Text", number: "Number", checkbox: "Checkbox" };

export default function SchemaFormBuilder() {
  const added = useRef(2);
  const [fields, setFields] = useState<FormFieldSpec[]>([
    { name: "q1", label: "Name of your team", required: true },
    { name: "q2", label: "How many of you will come?", kind: "number", min: 1 },
  ]);
  const change = (name: string, part: Partial<FormFieldSpec>) =>
    setFields((all) => all.map((field) => (field.name === name ? { ...field, ...part } : field)));

  return (
    <div className="grid w-full max-w-3xl gap-8 md:grid-cols-2">
      <section aria-label="Questions" className="flex min-w-0 flex-col gap-4">
        {fields.map(({ name, label, required = false }, i) => (
          <div key={name} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Input
              aria-label={`Question ${i + 1}`}
              className="min-w-0 flex-1"
              value={label}
              onValueChange={(next) => change(name, { label: next })}
            />
            <IconButton
              variant="ghost"
              label={`Remove question ${i + 1}`}
              onClick={() => setFields((all) => all.filter((field) => field.name !== name))}
            >
              <Trash2Icon aria-hidden="true" />
            </IconButton>
            <Field className="w-full">
              <FieldLabel>
                <Checkbox
                  checked={required}
                  onCheckedChange={(next) => change(name, { required: next })}
                />{" "}
                Needs an answer
              </FieldLabel>
            </Field>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {Object.entries(kinds).map(([kind, title]) => (
            <Button
              key={kind}
              variant="outline"
              size="sm"
              onClick={() => {
                added.current += 1;
                const name = `q${added.current}`;
                setFields((all) => [...all, { name, label: `New ${title.toLowerCase()}`, kind }]);
              }}
            >
              Add {title.toLowerCase()}
            </Button>
          ))}
        </div>
      </section>
      <SchemaForm
        aria-label="Preview"
        className="min-w-0 rounded-lg border border-border p-6"
        fields={fields}
        submitLabel="Sign up"
        onSubmit={() => {}}
      />
    </div>
  );
}
