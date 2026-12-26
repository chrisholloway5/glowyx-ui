"use client";

import { Attachment, AttachmentList } from "glowyx-ui";

// Stands in for a small picture from your server.
const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"%3E%3Cpath fill="%23c9d4f5" d="M0 0h160v120H0z"/%3E%3Ccircle cx="118" cy="34" r="14" fill="%23fbe3a4"/%3E%3Cpath fill="%238ea3e0" d="m0 92 44-42 34 30 26-20 56 44v16H0z"/%3E%3Cpath fill="%235a6fbd" d="m0 108 40-18 48 14 72-20v36H0z"/%3E%3C/svg%3E';

const files = [
  { name: "Terrace.jpg", bytes: 2_400_000, src: picture, status: "uploading", progress: 60 },
  { name: "Interview.mp3", bytes: 18_400_000, status: "processing" },
  { name: "Floor plan.pdf", bytes: 840_000, status: "ready" },
  { name: "Garden.png", src: picture, status: "error", error: "Larger than 20 MB" },
] as const;

export default function AttachmentStates() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      {(["tile", "row", "chip"] as const).map((variant) => (
        <AttachmentList key={variant} label={`As a ${variant}`}>
          {files.map((file) => (
            <Attachment
              key={file.name}
              {...file}
              variant={variant}
              onRetry={() => {}}
              onRemove={() => {}}
            />
          ))}
        </AttachmentList>
      ))}
    </div>
  );
}
