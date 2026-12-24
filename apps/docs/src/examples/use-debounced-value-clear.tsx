"use client";

import { Button, Field, FieldLabel, Input, useDebouncedValue } from "glowyx-ui";
import { useState } from "react";

const wait = (text: string) => (text === "" ? 0 : 600);

export default function UseDebouncedValueClear() {
  const [text, setText] = useState("Lisbon");
  const place = useDebouncedValue(text, wait);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Where to?</FieldLabel>
        <div className="flex gap-2">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="min-w-0"
          />
          <Button variant="outline" onClick={() => setText("")}>
            Clear
          </Button>
        </div>
      </Field>
      <p role="status" className="wrap-anywhere text-muted-foreground text-sm">
        {place === "" ? "Showing trips to everywhere." : `Showing trips to ${place}.`}
      </p>
    </div>
  );
}
