"use client";

import { Field, FieldLabel, Input, useThrottledCallback } from "glowyx-ui";
import { useState } from "react";

export default function UseThrottledCallbackValue() {
  const [title, setTitle] = useState("Autumn market");

  // A throttled value: state, set through the function.
  const [preview, setPreview] = useState(title);
  const showPreview = useThrottledCallback(setPreview, 500);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Title of the poster</FieldLabel>
        <Input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            showPreview(event.target.value);
          }}
        />
      </Field>
      <div className="flex min-h-32 items-center justify-center rounded-lg border border-border bg-muted p-4">
        <p className="wrap-anywhere text-center font-semibold text-2xl">{preview}</p>
      </div>
    </div>
  );
}
