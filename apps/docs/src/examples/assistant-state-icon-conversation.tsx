"use client";

import { AssistantStateIcon, Button } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { state: "idle", words: "Ask me anything.", next: "Ask for a table" },
  { state: "listening", words: "I’m listening.", next: "That was all" },
  { state: "thinking", words: "Looking for a table for four.", next: "Hear the answer" },
  { state: "speaking", words: "Lind’s has one at half past seven.", next: "Hear the rest" },
  { state: "waiting", words: "Shall I book it?", next: "Yes, book it" },
  { state: "error", words: "Lind’s doesn’t answer.", next: "Start again" },
] as const;

export default function AssistantStateIconConversation() {
  const [step, setStep] = useState(0);
  const { state, words, next } = steps[step] ?? steps[0];
  return (
    <div className="grid w-full max-w-sm justify-items-center gap-5 rounded-lg border border-border bg-card p-6 text-center text-card-foreground">
      <AssistantStateIcon state={state} size={48} className="text-primary" />
      <p role="status" className="text-sm">
        {words}
      </p>
      <Button size="sm" variant="outline" onClick={() => setStep((step + 1) % steps.length)}>
        {next}
      </Button>
    </div>
  );
}
