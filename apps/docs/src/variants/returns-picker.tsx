import { ReturnsPicker, ReturnsPickerSummary, type ReturnsPickerValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type returnsPicker from "../content/items/returns-picker.ts";

type Combination = CombinationOf<typeof returnsPicker>;

const items = [
  { id: "shirt", name: "Linen shirt", quantity: 1, price: "49.00", until: "2027-01-14" },
  { id: "socks", name: "Wool socks", quantity: 3, returnable: 2, price: "12.00" },
];
const blocked = [
  items[0] as (typeof items)[0],
  { id: "card", name: "Gift card", quantity: 1, price: "25.00", blocked: "Can't be returned" },
];
const reasons = [{ value: "size", label: "It doesn't fit" }];

const shirt = { id: "shirt", quantity: 1, reason: "size" };
const ticked: Record<Combination["state"], ReturnsPickerValue> = {
  "nothing ticked": [],
  "some ticked": [shirt],
  "all ticked": [shirt, { id: "socks", quantity: 2 }],
  "with blocked goods": [shirt],
  "working out the refund": [shirt],
};

export default function ReturnsPickerVariant({ density, size, state }: Combination) {
  return (
    <ReturnsPicker
      items={state === "with blocked goods" ? blocked : items}
      reasons={reasons}
      defaultValue={ticked[state]}
      density={density}
      size={size}
      currency="EUR"
      locale="en-IE"
      className="w-80 max-w-full"
    >
      <ReturnsPickerSummary
        total={state === "all ticked" ? "73.00" : "49.00"}
        busy={state === "working out the refund"}
      />
    </ReturnsPicker>
  );
}
