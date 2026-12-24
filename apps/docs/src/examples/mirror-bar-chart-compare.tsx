import { MirrorBarChart } from "glowyx-ui";

const residents = [
  { age: "0 to 14", women: 3300, men: 3480, womenThen: 4620, menThen: 4810 },
  { age: "15 to 29", women: 4270, men: 4190, womenThen: 5030, menThen: 5140 },
  { age: "30 to 44", women: 4980, men: 4870, womenThen: 4390, menThen: 4300 },
  { age: "45 to 59", women: 4120, men: 4010, womenThen: 3240, menThen: 3160 },
  { age: "60 to 74", women: 3150, men: 2790, womenThen: 2280, menThen: 1890 },
  { age: "75 and over", women: 1890, men: 1190, womenThen: 1020, menThen: 520 },
];

export default function MirrorBarChartCompare() {
  return (
    <MirrorBarChart
      data={residents}
      index="age"
      sides={[
        { key: "women", label: "Women" },
        { key: "men", label: "Men" },
      ]}
      compare={{ sides: ["womenThen", "menThen"], label: "Thirty years ago" }}
      order="reversed"
      label="Residents by age, now and thirty years ago"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
