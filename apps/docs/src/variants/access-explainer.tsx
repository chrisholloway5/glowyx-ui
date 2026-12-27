import { AccessExplainer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/access-explainer.ts";

export default function AccessExplainerVariant({ result, size }: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <AccessExplainer
        size={size}
        result={result}
        person={{ id: "mara", name: "Mara Lund" }}
        thing={{ name: "Payroll" }}
        right="open"
        steps={[
          {
            id: "role",
            text: "Finance has the role Reader",
            source: { kind: "role", label: "Reader" },
            effect: result === "denied" ? "deny" : "allow",
            decides: true,
          },
        ]}
      />
    </div>
  );
}
