import { ApprovalChain } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/approval-chain.ts";

export default function ApprovalChainVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <ApprovalChain
        {...props}
        locale="en-US"
        steps={[
          {
            id: "lead",
            title: "Team",
            need: "all",
            people: [{ id: "a", name: "Ana Lima", state: "yes" }],
          },
          {
            id: "finance",
            title: "Finance",
            need: "one",
            people: [{ id: "b", name: "Ben Okoro", state: "waiting" }],
          },
        ]}
      />
    </div>
  );
}
