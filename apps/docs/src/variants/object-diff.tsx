import { ObjectDiff } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/object-diff.ts";

export default function ObjectDiffVariant({ size, view }: CombinationOf<typeof entry>) {
  return (
    <ObjectDiff
      size={size}
      view={view}
      before={{ delivery: { town: "Lisbon" }, total: 49 }}
      after={{ delivery: { town: "Porto" }, total: 49 }}
    />
  );
}
