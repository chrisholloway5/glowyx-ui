import { DrillBarChart } from "glowyx-ui";

const sales = {
  name: "World",
  children: [
    {
      name: "Europe",
      children: [
        {
          name: "Germany",
          children: [
            { name: "Berlin", value: 18_400 },
            { name: "Hamburg", value: 12_900 },
            { name: "Munich", value: 11_200 },
          ],
        },
        {
          name: "France",
          children: [
            { name: "Paris", value: 21_700 },
            { name: "Lyon", value: 7_300 },
          ],
        },
        { name: "Portugal", value: 9_600 },
      ],
    },
    {
      name: "North America",
      children: [
        { name: "United States", value: 38_500 },
        { name: "Canada", value: 14_100 },
        { name: "Mexico", value: 8_800 },
      ],
    },
    {
      name: "Asia",
      children: [
        { name: "Japan", value: 19_300 },
        { name: "India", value: 15_600 },
        { name: "Vietnam", value: 6_200 },
        { name: "Indonesia", value: 4_900 },
      ],
    },
    {
      name: "Africa",
      children: [
        { name: "Kenya", value: 7_900 },
        { name: "Morocco", value: 5_400 },
      ],
    },
    { name: "Oceania", value: 6_700 },
  ],
};

export default function DrillBarChartBasic() {
  return (
    <DrillBarChart
      data={sales}
      label="Orders by place"
      valueLabel="Orders"
      className="w-full max-w-xl"
    />
  );
}
