"use client";

import { type Seat, SeatPicker, SeatPickerLegend, SeatPickerMap } from "glowyx-ui";

const zones = [
  { id: "ring", label: "Ringside", price: 60 },
  { id: "tier", label: "Upper tier", price: 35 },
];

/** Rows round the ring, each a little longer, with four ways in. */
const seats: Seat[] = Array.from({ length: 5 }, (_, row) => {
  const radius = 4 + row;
  const count = Math.floor(2 * Math.PI * radius);
  return Array.from({ length: count }, (_, i): Seat => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    return {
      id: `${row + 1}-${i + 1}`,
      row: String(row + 1),
      number: i + 1,
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      zone: row < 2 ? "ring" : "tier",
      status: (i * 7 + row * 3) % 11 === 0 ? "taken" : "free",
    };
  }).filter(({ x, y }) => Math.abs(x) > 0.9 && Math.abs(y) > 0.9);
}).flat();

const decor = [{ x: 0, y: 0, width: 5, height: 5, round: true, label: "Ring" }];

export default function SeatPickerRound() {
  return (
    <SeatPicker
      className="max-w-xl"
      seats={seats}
      zones={zones}
      currency="EUR"
      max={4}
      size="sm"
      aria-label="Seats in the arena"
    >
      <SeatPickerLegend />
      <SeatPickerMap decor={decor} showRows={false} />
    </SeatPicker>
  );
}
