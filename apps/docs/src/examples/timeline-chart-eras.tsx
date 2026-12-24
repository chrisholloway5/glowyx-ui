import { TimelineChart } from "glowyx-ui";

const uses = [
  { house: "Mill", use: "Flour mill", from: "1784", to: "1871" },
  { house: "Mill", use: "Sawmill", from: "1871", to: "1938" },
  { house: "Mill", use: "Museum", from: "1965", to: "2026" },
  { house: "Station", use: "Railway", from: "1862", to: "1984" },
  { house: "Station", use: "Library", from: "1991", to: "2026" },
  { house: "Town hall", use: "Market hall", from: "1802", to: "1899" },
  { house: "Town hall", use: "Council", from: "1899", to: "2026" },
];

export default function TimelineChartEras() {
  return (
    <TimelineChart
      data={uses}
      laneKey="house"
      startKey="from"
      endKey="to"
      nameKey="use"
      laneOrder="first"
      indexLabel="Building"
      showLabel
      label="What three buildings were used for"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
