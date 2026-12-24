"use client";

import { FileItem, type FileItemProps } from "glowyx-ui";
import { useEffect, useState } from "react";

interface Upload {
  name: string;
  bytes: number;
  state: FileItemProps["state"];
  progress?: number;
  error?: string;
}

const start: Upload[] = [
  { name: "Floor plan.pdf", bytes: 1_200_000, state: "done" },
  { name: "Interview with the architect.mp3", bytes: 18_400_000, state: "uploading", progress: 35 },
  { name: "Garden.png", bytes: 3_100_000, state: "error", error: "The connection was lost." },
];

export default function FileItemUpload() {
  const [files, setFiles] = useState(start);
  const running = files.some(({ state }) => state === "uploading");

  const change = (name: string, next: Partial<Upload>) =>
    setFiles((all) => all.map((file) => (file.name === name ? { ...file, ...next } : file)));

  // Stands in for the progress of a real upload.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () =>
        setFiles((all) =>
          all.map((file) => {
            if (file.state !== "uploading") return file;
            const progress = (file.progress ?? 0) + 5;
            return progress < 100 ? { ...file, progress } : { ...file, state: "done" };
          }),
        ),
      600,
    );
    return () => clearInterval(timer);
  }, [running]);

  return (
    <ul aria-label="Uploads" className="flex w-full max-w-md flex-col gap-2">
      {files.map((file) => (
        <FileItem
          key={file.name}
          {...file}
          render={<li />}
          onRetry={() => change(file.name, { state: "uploading", progress: 0 })}
          onRemove={() => setFiles((all) => all.filter(({ name }) => name !== file.name))}
        />
      ))}
    </ul>
  );
}
