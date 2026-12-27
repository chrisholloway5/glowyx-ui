import { DryRun } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/dry-run.ts";

export default function DryRunVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <DryRun
      size={size}
      plan={{
        counts: { add: 1, change: 1, remove: 0, skip: 0 },
        items: [
          { id: "1", kind: "add", title: "Nora Haddad" },
          { id: "2", kind: "change", title: "Lina Park" },
        ],
      }}
      runLabel="Import 2 customers"
      locale="en-US"
      onRun={() => {}}
    />
  );
}
