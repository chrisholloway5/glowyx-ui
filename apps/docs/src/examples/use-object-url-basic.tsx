"use client";

import { Field, FieldLabel, Input, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

export default function UseObjectUrlBasic() {
  const [file, setFile] = useState<File | null>(null);
  const url = useObjectUrl(file);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Cover picture</FieldLabel>
        <Input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
        />
      </Field>
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
        {url ? (
          // biome-ignore lint/performance/noImgElement: the file is on this device already, there is nothing to optimise.
          <img src={url} alt="Preview of the cover" className="size-full object-cover" />
        ) : (
          <p className="px-4 text-center text-muted-foreground text-sm">
            Your picture shows here before it is uploaded.
          </p>
        )}
      </div>
    </div>
  );
}
