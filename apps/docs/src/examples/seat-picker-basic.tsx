"use client";

import { SeatPicker, seatBlock } from "glowyx-ui";

const zones = [
  { id: "front", label: "Front", price: 38 },
  { id: "middle", label: "Middle", price: 32 },
  { id: "back", label: "Back", price: 24 },
];

const block = { perRow: 12, aisleAfter: 6 };
const seats = [
  ...seatBlock({ ...block, zone: "front", rows: ["A", "B"] }),
  ...seatBlock({ ...block, zone: "middle", rows: ["C", "D", "E"], origin: { x: 0, y: 2 } }),
  ...seatBlock({ ...block, zone: "back", rows: ["F", "G"], origin: { x: 0, y: 5 } }),
];

// Your server says which are gone.
const taken = new Set(["front-A-5", "front-A-6", "middle-C-7", "middle-C-8", "middle-D-3"]);
const now = seats.map((seat) =>
  taken.has(seat.id) ? { ...seat, status: "taken" as const } : seat,
);

export default function SeatPickerBasic() {
  return (
    <SeatPicker
      seats={now}
      zones={zones}
      currency="EUR"
      max={6}
      defaultValue={["middle-D-6", "middle-D-7"]}
      aria-label="Seats in the hall"
    />
  );
}
