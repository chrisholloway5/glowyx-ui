"use client";

import { SeatPicker, type SeatPickerProps, seatBlock } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type seatPicker from "../content/items/seat-picker.ts";

const zones = [
  { id: "front", label: "Front", price: 20 },
  { id: "back", label: "Back", price: 15 },
];
const seats = [
  ...seatBlock({ zone: "front", rows: 2, perRow: 8, aisleAfter: 4 }),
  ...seatBlock({
    zone: "back",
    rows: ["C", "D"],
    perRow: 8,
    aisleAfter: 4,
    origin: { x: 0, y: 2 },
  }),
].map((seat) => ({
  ...seat,
  status:
    seat.id === "front-A-3"
      ? ("taken" as const)
      : seat.id === "back-C-6"
        ? ("held" as const)
        : seat.status,
}));

const states: Record<
  CombinationOf<typeof seatPicker>["state"],
  Pick<SeatPickerProps, "value" | "readOnly">
> = {
  free: { value: [] },
  "some chosen": { value: ["front-B-4"] },
  "at the limit": { value: ["front-B-4", "front-B-5"] },
  "read only": { value: ["front-B-4", "front-B-5"], readOnly: true },
};

export default function SeatPickerVariant({ state, ...props }: CombinationOf<typeof seatPicker>) {
  return (
    <SeatPicker
      {...props}
      {...states[state]}
      className="w-96 max-w-full"
      aria-label={`${props.seatShape}, ${props.size}, ${state}`}
      seats={seats}
      zones={zones}
      max={2}
      currency="EUR"
      locale="en-IE"
    />
  );
}
