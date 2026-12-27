import { BulkResult } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/bulk-result.ts";

export default function BulkResultVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <BulkResult
      size={size}
      locale="en-US"
      outcomes={[{ id: "1", title: "Lina Park", status: "failed", cause: "Address missing" }]}
      verb={{ done: "changed", failed: "couldn’t be changed" }}
    />
  );
}
