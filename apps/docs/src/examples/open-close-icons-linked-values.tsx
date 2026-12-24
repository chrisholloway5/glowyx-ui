"use client";

import { Field, FieldLabel, LinkToggleIcon, NumberField, Toggle } from "glowyx-ui";
import { useState } from "react";

const ratio = 3 / 2;

export default function OpenCloseIconsLinkedValues() {
  const [size, setSize] = useState({ width: 1200, height: 800 });
  const [linked, setLinked] = useState(true);
  return (
    <div className="flex w-full max-w-sm flex-wrap items-end gap-2">
      <Field className="flex-[1_1_9rem]">
        <FieldLabel>Width</FieldLabel>
        <NumberField
          min={1}
          value={size.width}
          onValueChange={(width) => {
            if (width === null) return;
            setSize({ width, height: linked ? Math.round(width / ratio) : size.height });
          }}
        />
      </Field>
      <Toggle
        size="icon"
        aria-label="Keep the proportions"
        pressed={linked}
        onPressedChange={setLinked}
      >
        <LinkToggleIcon size="md" />
      </Toggle>
      <Field className="flex-[1_1_9rem]">
        <FieldLabel>Height</FieldLabel>
        <NumberField
          min={1}
          value={size.height}
          onValueChange={(height) => {
            if (height === null) return;
            setSize({ width: linked ? Math.round(height * ratio) : size.width, height });
          }}
        />
      </Field>
    </div>
  );
}
