"use client";

import { EyeToggleIcon, Field, FieldLabel, Input, Toggle } from "glowyx-ui";
import { useState } from "react";

export default function SlashToggleIconsPassword() {
  const [shown, setShown] = useState(false);
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Password</FieldLabel>
      <div className="relative">
        <Input
          type={shown ? "text" : "password"}
          defaultValue="seven green kettles"
          autoComplete="current-password"
          className="pe-11"
        />
        <Toggle
          size="icon-sm"
          aria-label="Show password"
          pressed={shown}
          onPressedChange={setShown}
          className="absolute inset-y-1 end-1 data-pressed:border-transparent data-pressed:bg-transparent"
        >
          <EyeToggleIcon size="md" lid />
        </Toggle>
      </div>
    </Field>
  );
}
