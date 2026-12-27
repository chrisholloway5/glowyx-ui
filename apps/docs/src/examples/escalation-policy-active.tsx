"use client";

import { EscalationPolicy, type EscalationStep, useNow } from "glowyx-ui";

const steps: EscalationStep[] = [
  { id: "1", after: 0, targets: [{ kind: "person", id: "a", name: "Ana" }], ways: ["push"] },
  { id: "2", after: 10, targets: [{ kind: "person", id: "b", name: "Ben" }], ways: ["call"] },
];

export default function EscalationPolicyActive() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <EscalationPolicy
      className="w-full max-w-sm"
      steps={steps}
      active={{ step: "1", since: opened - 4 * 60_000 }}
      locale="en-US"
    />
  );
}
