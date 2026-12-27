"use client";

import {
  Attachment,
  AttachmentList,
  type AttachmentProps,
  PromptInput,
  PromptInputAttach,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

type Upload = { id: number } & Pick<
  AttachmentProps,
  "name" | "bytes" | "src" | "file" | "status" | "progress"
>;

// Stands in for a small picture from your server.
const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"%3E%3Cpath fill="%23c9d4f5" d="M0 0h160v120H0z"/%3E%3Ccircle cx="118" cy="34" r="14" fill="%23fbe3a4"/%3E%3Cpath fill="%238ea3e0" d="m0 92 44-42 34 30 26-20 56 44v16H0z"/%3E%3Cpath fill="%235a6fbd" d="m0 108 40-18 48 14 72-20v36H0z"/%3E%3C/svg%3E';

const start: Upload[] = [
  { id: 1, name: "Terrace.jpg", bytes: 2_400_000, src: picture },
  { id: 2, name: "Floor plan.pdf", bytes: 840_000, status: "uploading", progress: 35 },
];
let last = start.length;

/** Stands in for the progress of a real upload. */
function further(upload: Upload): Upload {
  if (upload.status !== "uploading") return upload;
  const progress = (upload.progress ?? 0) + 5;
  return progress < 100 ? { ...upload, progress } : { ...upload, status: "ready" };
}

export default function AttachmentInAPrompt() {
  const [files, setFiles] = useState(start);
  const field = useRef<HTMLTextAreaElement>(null);
  const uploading = files.some(({ status }) => status === "uploading");

  useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(() => setFiles((all) => all.map(further)), 400);
    return () => clearInterval(timer);
  }, [uploading]);

  return (
    <PromptInput
      className="w-full max-w-xl"
      allowEmpty={files.length > 0}
      onFiles={(added) =>
        setFiles((all) => [
          ...all,
          ...added.map((file): Upload => ({ id: ++last, file, status: "uploading", progress: 0 })),
        ])
      }
      onSubmit={() => setFiles([])}
    >
      <PromptInputHeader>
        <AttachmentList layout="scroll" onEmptyFocus={() => field.current?.focus()}>
          {files.map(({ id, ...file }) => (
            <Attachment
              key={id}
              {...file}
              onRemove={() => setFiles((all) => all.filter((each) => each.id !== id))}
            />
          ))}
        </AttachmentList>
      </PromptInputHeader>
      <PromptInputTextarea ref={field} placeholder="Ask about your files" />
      <PromptInputToolbar>
        <PromptInputAttach />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
