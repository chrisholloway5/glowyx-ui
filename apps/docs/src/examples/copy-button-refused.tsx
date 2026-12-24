"use client";

import { CopyButton } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a server that has forgotten who you are. */
async function readKey(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  throw new Error("You have been signed out. Sign in again to copy the key.");
}

export default function CopyButtonRefused() {
  const [problem, setProblem] = useState("");
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <CopyButton
        value={readKey}
        label="Copy the key"
        showLabel
        variant="outline"
        onClick={() => setProblem("")}
        onCopyError={(error) => setProblem(error instanceof Error ? error.message : "")}
      />
      <p role="status" className="min-h-5 text-destructive text-sm">
        {problem}
      </p>
    </div>
  );
}
