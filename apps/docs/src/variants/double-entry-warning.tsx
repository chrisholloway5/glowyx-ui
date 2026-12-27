import { DoubleEntryWarning } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/double-entry-warning.ts";

export default function DoubleEntryWarningVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <DoubleEntryWarning
      size={size}
      matches={[{ id: "1", title: "Ana Silva", alike: ["same phone number"] }]}
    />
  );
}
