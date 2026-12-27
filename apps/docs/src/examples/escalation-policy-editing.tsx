"use client";

import { EscalationPolicy, type EscalationStep } from "glowyx-ui";
import { useState } from "react";

const first: EscalationStep[] = [
  { id: "1", after: 0, targets: [{ kind: "person", id: "a", name: "Ana" }], ways: ["push"] },
  { id: "2", after: 10, targets: [{ kind: "person", id: "b", name: "Ben" }], ways: ["call"] },
];

export default function EscalationPolicyEditing() {
  const [steps, setSteps] = useState(first);
  return (
    <EscalationPolicy
      className="w-full max-w-sm"
      steps={steps}
      onStepsChange={setSteps}
      onTest={() => {}}
      locale="en-US"
    />
  );
}
