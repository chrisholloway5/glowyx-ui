import { AreaChart } from "glowyx-ui";

const energy = [
  { year: "2016", wind: 80, solar: 38, water: 21, gas: 82, coal: 262 },
  { year: "2018", wind: 110, solar: 46, water: 18, gas: 83, coal: 229 },
  { year: "2020", wind: 131, solar: 50, water: 19, gas: 95, coal: 134 },
  { year: "2022", wind: 125, solar: 61, water: 17, gas: 79, coal: 181 },
  { year: "2024", wind: 139, solar: 74, water: 22, gas: 80, coal: 106 },
];

export default function AreaChartInside() {
  return (
    <AreaChart
      data={energy}
      index="year"
      series={[
        { key: "wind", label: "Wind" },
        { key: "solar", label: "Solar" },
        { key: "water", label: "Water" },
        { key: "gas", label: "Gas" },
        { key: "coal", label: "Coal" },
      ]}
      labels="inside"
      size="lg"
      valueAxis={{ title: "Terawatt hours" }}
      label="Electricity by source"
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
