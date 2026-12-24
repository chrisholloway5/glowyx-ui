import { RadarChart } from "glowyx-ui";

const engines = [
  { figure: "Power, kW", compact: 85, touring: 140, most: 200 },
  { figure: "Torque, Nm", compact: 172, touring: 320, most: 400 },
  { figure: "Range, km", compact: 640, touring: 910, most: 1000 },
  { figure: "Boot, litres", compact: 311, touring: 605, most: 650 },
  { figure: "Seats", compact: 4, touring: 7, most: 7 },
];

export default function RadarChartOwnScales() {
  return (
    <RadarChart
      data={engines}
      index="figure"
      series={[
        { key: "compact", label: "Compact" },
        { key: "touring", label: "Touring" },
      ]}
      maxKey="most"
      maxLabel="Highest in the class"
      label="Two cars, each figure as a share of the highest in the class"
      locale="en-US"
      className="w-full"
    />
  );
}
