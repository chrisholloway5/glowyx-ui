"use client";

import { Field, FieldLabel, Input, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

// One component for each file: a hook can't be called in a loop.
function Picture({ file }: { file: File }) {
  return (
    <li className="min-w-0">
      {/* biome-ignore lint/performance/noImgElement: the file is on this device already, there is nothing to optimise. */}
      <img
        src={useObjectUrl(file)}
        alt=""
        className="aspect-square w-full rounded-md border border-border bg-muted object-cover"
      />
      <p className="mt-1 truncate text-muted-foreground text-xs">{file.name}</p>
    </li>
  );
}

export default function UseObjectUrlList() {
  const [files, setFiles] = useState<File[]>([]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Pictures of the flat</FieldLabel>
        <Input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => setFiles(Array.from(event.currentTarget.files ?? []))}
        />
      </Field>
      {files.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3">
          {files.map((file, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two files may share a name, and the list is only ever replaced whole.
            <Picture key={index} file={file} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">No pictures yet.</p>
      )}
    </div>
  );
}
