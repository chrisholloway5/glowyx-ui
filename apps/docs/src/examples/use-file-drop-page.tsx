"use client";

import { Button, useAnnounce, useFileDrop } from "glowyx-ui";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";

export default function UseFileDropPage() {
  const [files, setFiles] = useState(["Contract.pdf", "Floor plan.pdf"]);
  const input = useRef<HTMLInputElement>(null);
  const { announce, region } = useAnnounce();
  const add = (added: File[]) => {
    setFiles((before) => [...before, ...added.map((file) => file.name)]);
    announce(`Files added: ${added.length}`);
  };
  const { over } = useFileDrop("page", { folders: true, onFiles: add });

  return (
    <div className="relative w-full max-w-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Shared folder</h3>
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <Upload aria-hidden="true" />
          Add files
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>
      <ul className="mt-3 divide-y divide-border border-border border-y text-sm">
        {files.map((name, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: names may repeat, and the list only grows.
          <li key={index} className="wrap-anywhere py-2">
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-muted-foreground text-sm">Or drop files and folders anywhere.</p>
      {region}
      {over && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-xl border-2 border-primary bg-background/90">
          <p className="font-semibold text-lg">Let go to add to the shared folder</p>
        </div>
      )}
    </div>
  );
}
