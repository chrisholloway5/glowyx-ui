import { DeliveryTracker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type deliveryTracker from "../content/items/delivery-tracker.ts";

const start = [
  { id: "packed", label: "Packed" },
  { id: "travelling", label: "On its way" },
];
const failed = { id: "attempt", label: "Nobody in", status: "failed" } as const;

const states = {
  "on its way": { steps: [...start, { id: "door", label: "Delivered" }], current: "travelling" },
  delivered: { steps: [...start, { id: "door", label: "Delivered" }], current: null },
  "failed attempt": {
    steps: [...start, failed, { id: "again", label: "Second try" }],
    current: "attempt",
  },
  "being returned": {
    steps: [...start, failed, { id: "back", label: "Going back" }],
    current: "back",
  },
};

export default function DeliveryTrackerVariant({
  state,
  orientation,
  ...look
}: CombinationOf<typeof deliveryTracker>) {
  return (
    <DeliveryTracker
      {...look}
      {...states[state]}
      orientation={orientation}
      className={orientation === "horizontal" ? "w-md max-w-full" : "w-44 max-w-full"}
    />
  );
}
