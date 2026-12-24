"use client";

import { Button, SequenceDiagram, type SequenceStep } from "glowyx-ui";
import { useState } from "react";

const steps: SequenceStep[] = [
  { from: "visitor", to: "app", text: "Presses Sign in" },
  { from: "app", to: "identity", text: "Asks who it is" },
  { from: "identity", to: "visitor", text: "Shows its own form" },
  { from: "visitor", to: "identity", text: "Name and code", kind: "answer" },
  { from: "identity", to: "app", text: "Token", kind: "answer" },
  { from: "app", to: "visitor", text: "Opens the start page", kind: "answer" },
];

export default function SequenceDiagramWalk() {
  const [step, setStep] = useState(1);

  return (
    <div className="flex w-full flex-col gap-4">
      <SequenceDiagram
        label="Signing in with another service"
        actors={[
          { id: "visitor", label: "Visitor", kind: "person" },
          { id: "app", label: "App", kind: "system" },
          { id: "identity", label: "Identity service", kind: "system" },
        ]}
        steps={steps}
        active={step}
        onActiveChange={setStep}
      />
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={step === 1}
          focusableWhenDisabled
          onClick={() => setStep(step - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          disabled={step === steps.length}
          focusableWhenDisabled
          onClick={() => setStep(step + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
