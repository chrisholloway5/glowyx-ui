"use client";

import { SeatPicker, SeatPickerLegend, SeatPickerList, SeatPickerMap, seatBlock } from "glowyx-ui";

const zones = [
  { id: "stalls", label: "Stalls", price: 45 },
  { id: "circle", label: "Circle", price: 36 },
  { id: "gallery", label: "Gallery", price: 22 },
];

const notes: Record<string, string> = {
  "stalls-C-1": "wheelchair",
  "stalls-C-2": "companion",
  "gallery-H-1": "limited view",
  "gallery-H-12": "limited view",
};
const taken = new Set(["stalls-A-7", "stalls-A-5", "stalls-B-2", "stalls-B-4", "circle-E-8"]);
const held = new Set(["circle-F-3", "circle-F-5"]);

// The ends of a row are nearer to the stage, and odd numbers are on the left.
const block = { perRow: 12, aisleAfter: [3, 9], curve: 0.8, numbering: "odd-even" } as const;
const seats = [
  ...seatBlock({ ...block, zone: "stalls", rows: ["A", "B", "C"] }),
  ...seatBlock({ ...block, zone: "circle", rows: ["D", "E", "F"], origin: { x: 0, y: 3.7 } }),
  ...seatBlock({ ...block, zone: "gallery", rows: ["G", "H"], origin: { x: 0, y: 7.4 } }),
].map((seat) => ({
  ...seat,
  note: notes[seat.id],
  status: taken.has(seat.id)
    ? ("taken" as const)
    : held.has(seat.id)
      ? ("held" as const)
      : seat.status,
}));

export default function SeatPickerHall() {
  return (
    <SeatPicker
      noGaps
      className="max-w-3xl"
      seats={seats}
      zones={zones}
      currency="EUR"
      max={8}
      defaultValue={["stalls-B-1", "stalls-B-3"]}
      aria-label="Seats in the theatre"
    >
      <SeatPickerMap stage="Stage" />
      <SeatPickerLegend />
      <SeatPickerList />
    </SeatPicker>
  );
}
