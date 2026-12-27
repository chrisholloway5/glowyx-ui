import { EscalationPolicy } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/escalation-policy.ts";

export default function EscalationPolicyVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <EscalationPolicy
      size={size}
      className="w-72"
      steps={[
        { id: "1", after: 0, targets: [{ kind: "person", id: "a", name: "Ana" }], ways: ["push"] },
      ]}
    />
  );
}
