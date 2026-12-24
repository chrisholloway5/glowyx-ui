"use client";

import {
  Button,
  TaskTray,
  TaskTrayProvider,
  type TaskTrayRunContext,
  useTaskTray,
} from "glowyx-ui";
import { FileTextIcon } from "lucide-react";

const files = [
  { name: "Lease 2026, signed by both parties.pdf", size: "2.4 MB", steps: 9 },
  { name: "Floor plan.pdf", size: "1.2 MB", steps: 5 },
  { name: "Inventory of the kitchen.xlsx", size: "84 KB", steps: 3 },
  { name: "Energy certificate.pdf", size: "310 KB", steps: 4 },
  { name: "Meter readings.csv", size: "12 KB", steps: 2 },
  { name: "Letter to the neighbours.docx", size: "46 KB", steps: 3 },
];

/** Stands in for your own upload, which passes `signal` on to its request. */
async function upload(steps: number, { signal, onProgress }: TaskTrayRunContext) {
  for (let step = 0; step < steps; step += 1) {
    onProgress((step / steps) * 100);
    await new Promise((resolve) => setTimeout(resolve, 500));
    signal.throwIfAborted();
  }
}

function UploadButton() {
  const { run } = useTaskTray();
  return (
    <Button
      onClick={() => {
        for (const { name, size, steps } of files) {
          run(
            { title: name, detail: size, icon: <FileTextIcon />, group: "Uploading" },
            (context) => upload(steps, context),
          );
        }
      }}
    >
      Upload six files
    </Button>
  );
}

export default function TaskTrayUploads() {
  return (
    <TaskTrayProvider>
      <UploadButton />
      <TaskTray />
    </TaskTrayProvider>
  );
}
