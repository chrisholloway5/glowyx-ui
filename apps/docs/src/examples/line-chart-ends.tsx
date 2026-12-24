import { LineChart } from "glowyx-ui";

const years = [
  { year: "2019", rail: 38, road: 71, air: 24, sea: 19 },
  { year: "2020", rail: 21, road: 58, air: 9, sea: 17 },
  { year: "2021", rail: 26, road: 63, air: 13, sea: 18 },
  { year: "2022", rail: 35, road: 66, air: 21, sea: 19 },
  { year: "2023", rail: 42, road: 64, air: 25, sea: 21 },
  { year: "2024", rail: 47, road: 61, air: 27, sea: 22 },
  { year: "2025", rail: 53, road: 58, air: 28, sea: 26 },
];

export default function LineChartEnds() {
  return (
    <LineChart
      data={years}
      index="year"
      series={[
        { key: "road", label: "Road" },
        { key: "rail", label: "Rail" },
        { key: "air", label: "Air" },
        { key: "sea", label: "Inland water" },
      ]}
      label="Journeys by means of transport, in millions"
      labels="ends"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
