import { ChangeSummary } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/change-summary.ts";

export default function ChangeSummaryVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <ChangeSummary
      size={size}
      className="w-64"
      changes={[{ name: "price", label: "Price", before: "9 €", after: "11 €" }]}
    />
  );
}
