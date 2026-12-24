"use client";

import {
  Button,
  SeatPicker,
  type SeatPickerActions,
  SeatPickerList,
  SeatPickerMap,
  seatBlock,
} from "glowyx-ui";
import { useRef } from "react";

const zones = [
  { id: "stalls", label: "Stalls", price: 28 },
  { id: "balcony", label: "Balcony", price: 19 },
];
const gone = ["C-5", "C-6", "C-7", "B-4", "D-9"].map((id) => `stalls-${id}`);
const seats = [
  ...seatBlock({ zone: "stalls", rows: 5, perRow: 14, aisleAfter: 7 }),
  ...seatBlock({ zone: "balcony", rows: ["F", "G"], perRow: 15, origin: { x: 0, y: 6 } }),
].map((seat) => (gone.includes(seat.id) ? { ...seat, status: "taken" as const } : seat));

export default function SeatPickerBest() {
  const plan = useRef<SeatPickerActions>(null);
  return (
    <SeatPicker
      actionsRef={plan}
      className="max-w-2xl"
      seats={seats}
      zones={zones}
      currency="EUR"
      max={6}
      size="sm"
    >
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => plan.current?.best(4, { zone: "stalls" })}>
          Four in the stalls
        </Button>
        <Button variant="outline" onClick={() => plan.current?.best(2)}>
          The best two
        </Button>
      </div>
      <SeatPickerMap stage="Screen" />
      <SeatPickerList />
    </SeatPicker>
  );
}
