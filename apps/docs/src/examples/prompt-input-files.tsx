"use client";

import {
  FileTypeIcon,
  IconButton,
  PromptInput,
  PromptInputAttach,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { X } from "lucide-react";
import { useState } from "react";

let count = 0;
/** Two files may have the same name, so each gets an id. */
const attach = (file: File) => ({ id: ++count, file });

export default function PromptInputFiles() {
  const [files, setFiles] = useState(() => [
    { id: 0, file: new File([], "Lease for Hill Street 4.pdf") },
  ]);
  const [refused, setRefused] = useState("");
  const remove = (file: File) => setFiles((all) => all.filter((each) => each.file !== file));

  return (
    <div className="w-full max-w-xl space-y-3">
      <PromptInput
        accept="image/*,.pdf,.txt"
        onFiles={(added, { rejected }) => {
          setFiles((all) => [...all, ...added.map(attach)]);
          setRefused(rejected.map(({ name }) => name).join(", "));
        }}
        pasteAsFileFrom={2000}
        onPasteUndo={remove}
        allowEmpty={files.length > 0}
        onSubmit={() => {
          setFiles([]);
          setRefused("");
        }}
      >
        {files.length > 0 && (
          <PromptInputHeader>
            {files.map(({ id, file }) => (
              <span
                key={id}
                className="flex max-w-full items-center gap-2 rounded-lg border border-border py-1 ps-2 pe-1 text-sm"
              >
                <FileTypeIcon name={file.name} size="sm" />
                <span className="min-w-0 truncate">{file.name}</span>
                <IconButton size="sm" label={`Remove ${file.name}`} onClick={() => remove(file)}>
                  <X />
                </IconButton>
              </span>
            ))}
          </PromptInputHeader>
        )}
        <PromptInputTextarea placeholder="Ask about your files" />
        <PromptInputToolbar>
          <PromptInputAttach />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="wrap-anywhere min-h-5 px-4 text-muted-foreground text-sm">
        {refused && `Only pictures, PDFs and text files can be added, not ${refused}.`}
      </p>
    </div>
  );
}
