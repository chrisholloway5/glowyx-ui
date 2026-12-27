import { EscalationPolicy, type EscalationStep } from "glowyx-ui";
import { useState } from "react";

const first: EscalationStep[] = [
  { id: "1", after: 0, targets: [{ kind: "person", id: "a", name: "Ana" }], ways: ["push"] },
  {
    id: "2",
    after: 10,
    targets: [{ kind: "team", id: "t", name: "Pneumonoultramicroscopicsilicovolcanoconiosis" }],
    ways: ["call"],
  },
];

export function Editing() {
  const [steps, setSteps] = useState(first);
  return <EscalationPolicy steps={steps} onStepsChange={setSteps} onTest={() => {}} />;
}
