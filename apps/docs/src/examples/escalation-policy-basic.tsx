import { EscalationPolicy, type EscalationStep } from "glowyx-ui";

const ana = { kind: "person", id: "ana", name: "Ana Silva" } as const;
const steps: EscalationStep[] = [
  { id: "1", after: 0, targets: [ana], ways: ["push"] },
  {
    id: "2",
    after: 10,
    targets: [{ kind: "rota", id: "desk", name: "Night desk", now: "Ben" }],
    ways: ["call", "text"],
  },
  {
    id: "3",
    after: 30,
    targets: [{ kind: "team", id: "ops", name: "Operations" }],
    ways: ["mail"],
  },
];

export default function EscalationPolicyBasic() {
  return <EscalationPolicy className="w-full max-w-sm" steps={steps} repeat={2} locale="en-US" />;
}
