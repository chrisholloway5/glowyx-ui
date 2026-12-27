import { BuyingGroup } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/buying-group.ts";

const parts = [
  { id: "decides", label: "Decides", needed: true },
  { id: "pays", label: "Pays", needed: true },
];

export default function BuyingGroupVariant({ view, size }: CombinationOf<typeof entry>) {
  return (
    <BuyingGroup
      view={view}
      size={size}
      locale="en-US"
      parts={parts}
      people={[{ id: "1", name: "Lin Berg", part: "decides", stance: "for" }]}
    />
  );
}
