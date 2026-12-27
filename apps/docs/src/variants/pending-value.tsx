import { PendingValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/pending-value.ts";

export default function PendingValueVariant(props: CombinationOf<typeof entry>) {
  return <PendingValue {...props} value="€1,200" pending="€1,350" by="Ben Okoro" />;
}
