import { SelectionSums } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/selection-sums.ts";

const lists = {
  numbers: [1240, 86.5, 415],
  mixed: [1240, 86.5, "to come", null],
  texts: ["to come", "paid"],
  "too few": [1240],
};

export default function SelectionSumsVariant({ size, values }: CombinationOf<typeof entry>) {
  return (
    <SelectionSums
      size={size}
      values={lists[values]}
      locale="en-US"
      labels={{ group: () => `${size}, ${values}` }}
    />
  );
}
