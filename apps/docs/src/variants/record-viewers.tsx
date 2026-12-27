import { RecordViewers } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/record-viewers.ts";

export default function RecordViewersVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <RecordViewers
      size={size}
      viewers={[
        { id: "ana", name: "Ana Silva", doing: "writing" },
        { id: "ben", name: "Ben Okafor", doing: "reading" },
      ]}
    />
  );
}
