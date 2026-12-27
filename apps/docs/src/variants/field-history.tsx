import { FieldHistory } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/field-history.ts";

export default function FieldHistoryVariant({ size }: CombinationOf<typeof entry>) {
  return <FieldHistory label="Price" size={size} entries={[]} />;
}
