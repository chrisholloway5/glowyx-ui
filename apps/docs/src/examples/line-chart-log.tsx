import { LineChart } from "glowyx-ui";

const years = [
  { year: "2016", devices: 12 },
  { year: "2017", devices: 85 },
  { year: "2018", devices: 640 },
  { year: "2019", devices: 3900 },
  { year: "2020", devices: 14200 },
  { year: "2021", devices: 61000 },
  { year: "2022", devices: 188000 },
  { year: "2023", devices: 420000 },
  { year: "2024", devices: 730000 },
  { year: "2025", devices: 1150000 },
];

export default function LineChartLog() {
  return (
    <LineChart
      data={years}
      index="year"
      series={[{ key: "devices", label: "Devices" }]}
      label="Devices in use"
      description="From 12 to more than a million in nine years. Each gridline is ten times the one below it."
      valueScale="log"
      points="all"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
