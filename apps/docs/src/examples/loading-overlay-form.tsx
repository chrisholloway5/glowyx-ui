"use client";

import { Button, Field, FieldDescription, FieldLabel, Input, LoadingOverlay } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function LoadingOverlayForm() {
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(() => setChecking(false), 1500);
    return () => clearTimeout(timer);
  }, [checking]);
  return (
    <LoadingOverlay
      loading={checking}
      label="Looking up the address"
      indicator="bar"
      className="w-full max-w-sm rounded-lg border border-border p-5"
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setChecking(true);
        }}
      >
        <Field>
          <FieldLabel>Postcode</FieldLabel>
          <Input name="postcode" autoComplete="postal-code" defaultValue="1012 AB" />
          <FieldDescription>Press Enter: the focus comes back to this field.</FieldDescription>
        </Field>
        <Button type="submit" className="self-start">
          Look up
        </Button>
      </form>
    </LoadingOverlay>
  );
}
