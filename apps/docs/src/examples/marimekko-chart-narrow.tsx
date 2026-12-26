import { MarimekkoChart } from "glowyx-ui";

const budget = [
  { area: "Schools", staff: 210, buildings: 64, other: 38 },
  { area: "Roads and paths", staff: 48, buildings: 131, other: 22 },
  { area: "Care", staff: 122, buildings: 18, other: 41 },
  { area: "Parks", staff: 31, buildings: 14, other: 19 },
  { area: "Libraries", staff: 22, buildings: 8, other: 9 },
];

export default function MarimekkoChartNarrow() {
  return (
    <MarimekkoChart
      data={budget}
      index="area"
      series={[
        { key: "staff", label: "Staff" },
        { key: "buildings", label: "Building work" },
        { key: "other", label: "Other" },
      ]}
      indexLabel="Area"
      label="What the town spends, in millions"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
