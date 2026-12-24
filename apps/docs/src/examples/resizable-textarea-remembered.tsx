"use client";

import { Field, FieldDescription, FieldLabel, ResizableTextarea, useRemembered } from "glowyx-ui";

const isRows = (value: unknown) => (typeof value === "number" ? value : undefined);

export default function ResizableTextareaRemembered() {
  const { value: rows, setValue: setRows } = useRemembered("diary-rows", {
    defaultValue: 4,
    parse: isRows,
  });
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Diary</FieldLabel>
      <ResizableTextarea rows={rows} onRowsChange={(next) => setRows(next ?? 4)} />
      <FieldDescription>It is as high as you left it when you come back.</FieldDescription>
    </Field>
  );
}
