import { CorrelationMatrix, correlations } from "glowyx-ui";

// One row for each flat. A missing number only takes the row out of the pairs that need it.
const flats = [
  { rent: 940, size: 42, rooms: 2, floor: 3, station: 11 },
  { rent: 1280, size: 58, rooms: 2, floor: 1, station: 4 },
  { rent: 1520, size: 71, rooms: 3, floor: 4, station: 6 },
  { rent: 880, size: 39, rooms: 1, floor: 0, station: 14 },
  { rent: 2140, size: 96, rooms: 4, floor: 5, station: 5 },
  { rent: 1190, size: 61, rooms: 3, floor: 2, station: 17 },
  { rent: 1730, size: 78, rooms: 3, floor: null, station: 3 },
  { rent: 1050, size: 47, rooms: 2, floor: 6, station: 9 },
  { rent: 1890, size: 88, rooms: 4, floor: 1, station: 8 },
  { rent: 760, size: 33, rooms: 1, floor: 2, station: 16 },
];

const result = correlations(flats, [
  { key: "rent", label: "Rent" },
  { key: "size", label: "Size" },
  { key: "rooms", label: "Rooms" },
  { key: "floor", label: "Floor" },
  { key: "station", label: "Minutes to the station" },
]);

export default function CorrelationMatrixFromRows() {
  return (
    <CorrelationMatrix
      {...result}
      order="strength"
      label="What makes a flat dear"
      countLabel="{count} flats"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
