"use client";

import { Field, FieldLabel, Input, useComposing } from "glowyx-ui";
import { useRef } from "react";

export default function UseComposingBasic() {
  const ref = useRef<HTMLDivElement>(null);
  const { composing } = useComposing(ref);

  return (
    <div ref={ref} className="flex w-full max-w-sm flex-col gap-2">
      <Field>
        <FieldLabel>Your name</FieldLabel>
        <Input />
      </Field>
      <p className="text-muted-foreground text-sm">
        {composing
          ? "A word is being put together."
          : "Try it with a Japanese or Chinese keyboard."}
      </p>
    </div>
  );
}
