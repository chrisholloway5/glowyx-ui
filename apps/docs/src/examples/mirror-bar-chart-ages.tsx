import { MirrorBarChart } from "glowyx-ui";

const residents = [
  { age: "0 to 9", women: 2140, men: 2260 },
  { age: "10 to 19", women: 2310, men: 2420 },
  { age: "20 to 29", women: 3120, men: 2980 },
  { age: "30 to 39", women: 3460, men: 3390 },
  { age: "40 to 49", women: 2890, men: 2910 },
  { age: "50 to 59", women: 2750, men: 2640 },
  { age: "60 to 69", women: 2230, men: 2010 },
  { age: "70 to 79", women: 1720, men: 1380 },
  { age: "80 and over", women: 1090, men: 640 },
];

export default function MirrorBarChartAges() {
  return (
    <MirrorBarChart
      data={residents}
      index="age"
      sides={[
        { key: "women", label: "Women" },
        { key: "men", label: "Men" },
      ]}
      joined
      order="reversed"
      label="Residents by age"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
