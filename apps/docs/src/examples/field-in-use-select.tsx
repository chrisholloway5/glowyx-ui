"use client";

import {
  Button,
  Field,
  FieldInUse,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { useState } from "react";

const states = { draft: "Draft", ready: "Ready", live: "Live" };

export default function FieldInUseSelect() {
  const [theirs, setTheirs] = useState(true);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <FieldInUse className="w-full" by={theirs ? { id: "mia", name: "Mia Larsen" } : null}>
        {({ readOnly }) => (
          <Field>
            <FieldLabel nativeLabel={false} render={<div />}>
              State
            </FieldLabel>
            <Select items={states} defaultValue="draft" readOnly={readOnly}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(states).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </FieldInUse>
      <Button size="sm" variant="outline" onClick={() => setTheirs(!theirs)}>
        {theirs ? "Mia stops" : "Mia starts"}
      </Button>
    </div>
  );
}
