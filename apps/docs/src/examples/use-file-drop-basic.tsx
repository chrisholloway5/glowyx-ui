"use client";

import { Button, useAnnounce, useFileDrop } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseFileDropBasic() {
  const [files, setFiles] = useState<string[]>([]);
  const [refused, setRefused] = useState<string[]>([]);
  const area = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { announce, region } = useAnnounce();

  function add(added: File[], left: File[] = []) {
    setFiles((before) => [...before, ...added.map((file) => file.name)]);
    setRefused(left.map((file) => file.name));
    announce(`${added.length} added, ${left.length} left out`);
  }

  const { over, fits } = useFileDrop(area, {
    accept: "image/*",
    onFiles: (added, details) => add(added, details.refused),
  });
  const wrong = over && fits === false;

  return (
    <div
      ref={area}
      className={`relative flex min-h-48 w-full max-w-md flex-col items-center justify-center gap-3 rounded-lg border-2 p-6 text-center text-sm ${
        wrong
          ? "border-destructive bg-destructive/5"
          : over
            ? "border-primary bg-primary/10"
            : "border-input border-dashed"
      }`}
    >
      <p className="font-medium">
        {wrong ? "Only pictures can go here" : over ? "Let go to add them" : "Drop pictures here"}
      </p>
      <Button variant="outline" onClick={() => input.current?.click()}>
        Or choose them
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          add(Array.from(event.target.files ?? []));
          // So that the same file can be chosen again.
          event.target.value = "";
        }}
      />
      {files.length > 0 && (
        <p className="wrap-anywhere text-muted-foreground">Added: {files.join(", ")}</p>
      )}
      {refused.length > 0 && (
        <p className="wrap-anywhere text-destructive">Not a picture: {refused.join(", ")}</p>
      )}
      {region}
    </div>
  );
}
