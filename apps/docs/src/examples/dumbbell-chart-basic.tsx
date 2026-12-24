import { DumbbellChart } from "glowyx-ui";

const cities = [
  { city: "Copenhagen", before: 45, now: 62 },
  { city: "Amsterdam", before: 48, now: 57 },
  { city: "Berlin", before: 34, now: 51 },
  { city: "Vienna", before: 39, now: 41 },
  { city: "Paris", before: 14, now: 38 },
  { city: "Oslo", before: 25, now: 35 },
  { city: "Milan", before: 22, now: 27 },
  { city: "Madrid", before: 12, now: 19 },
  { city: "London", before: 13, now: 18 },
  { city: "Dublin", before: 15, now: 15 },
];

export default function DumbbellChartBasic() {
  return (
    <DumbbellChart
      data={cities}
      index="city"
      series={[
        { key: "before", label: "2015" },
        { key: "now", label: "2025" },
      ]}
      label="Trips by bike out of 100, by city"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
