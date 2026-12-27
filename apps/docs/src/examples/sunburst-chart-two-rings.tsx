import { SunburstChart } from "glowyx-ui";

const visits = {
  name: "Visits",
  children: [
    {
      name: "Search",
      children: [
        { name: "Phone", value: 5200 },
        { name: "Desktop", value: 3900 },
        { name: "Tablet", value: 600 },
      ],
    },
    {
      name: "Direct",
      children: [
        { name: "Desktop", value: 3100 },
        { name: "Phone", value: 1700 },
        { name: "Tablet", value: 240 },
      ],
    },
    {
      name: "Newsletter",
      children: [
        { name: "Phone", value: 2100 },
        { name: "Desktop", value: 900 },
      ],
    },
  ],
};

export default function SunburstChartTwoRings() {
  return (
    <SunburstChart
      data={visits}
      levels={2}
      drill={false}
      center="total"
      legend
      defaultValue="/Search/Phone"
      label="Visits by source and device"
      valueLabel="Visits"
      className="w-full"
    />
  );
}
