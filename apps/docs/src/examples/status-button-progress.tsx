"use client";

import { StatusButton } from "glowyx-ui";
import { UploadIcon } from "lucide-react";
import { useState } from "react";

export default function StatusButtonProgress() {
  const [progress, setProgress] = useState(0);

  // Stands for an upload that says how far it is.
  async function upload() {
    for (let step = 0; step <= 20; step++) {
      setProgress(step / 20);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }

  return (
    <StatusButton
      size="lg"
      action={upload}
      progress={progress}
      pendingLabel="Uploading"
      successLabel="Uploaded"
      errorLabel="Try again"
    >
      <UploadIcon aria-hidden="true" />
      Upload 12 photos
    </StatusButton>
  );
}
