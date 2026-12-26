"use client";

import { Button, DocumentStateIcon } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { state: "draft", words: "Draft", next: "Send for review" },
  { state: "review", words: "In review", next: "Sign" },
  { state: "signed", words: "Signed", next: "Publish" },
  { state: "published", words: "Published", next: "Archive" },
  { state: "archived", words: "Archived", next: "Start a new draft" },
] as const;

export default function DocumentStateIconSteps() {
  const [step, setStep] = useState(0);
  const { state, words, next } = steps[step] ?? steps[0];
  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="grid gap-1">
        <span className="font-medium">Annual report</span>
        <span role="status" className="flex items-center gap-2 text-muted-foreground text-sm">
          <DocumentStateIcon state={state} />
          {words}
        </span>
      </div>
      <Button size="sm" variant="outline" onClick={() => setStep((step + 1) % steps.length)}>
        {next}
      </Button>
    </div>
  );
}
