import { BumpChart } from "glowyx-ui";

const season = [
  { month: "Sep", oak: 9, birch: 12, cedar: 7, maple: 10, willow: 4, elm: 6, ash: 3, pine: 5 },
  { month: "Oct", oak: 18, birch: 19, cedar: 15, maple: 21, willow: 10, elm: 12, ash: 9, pine: 8 },
  {
    month: "Nov",
    oak: 30,
    birch: 25,
    cedar: 24,
    maple: 28,
    willow: 19,
    elm: 17,
    ash: 18,
    pine: 12,
  },
  {
    month: "Dec",
    oak: 41,
    birch: 31,
    cedar: 36,
    maple: 33,
    willow: 31,
    elm: 22,
    ash: 24,
    pine: 20,
  },
  {
    month: "Jan",
    oak: 49,
    birch: 37,
    cedar: 48,
    maple: 39,
    willow: 44,
    elm: 28,
    ash: 30,
    pine: 31,
  },
  {
    month: "Feb",
    oak: 56,
    birch: 43,
    cedar: 60,
    maple: 44,
    willow: 55,
    elm: 33,
    ash: 35,
    pine: 41,
  },
  {
    month: "Mar",
    oak: 62,
    birch: 51,
    cedar: 71,
    maple: 48,
    willow: 67,
    elm: 40,
    ash: 38,
    pine: 52,
  },
];
const teams = [
  { key: "oak", label: "Oak" },
  { key: "birch", label: "Birch" },
  { key: "cedar", label: "Cedar" },
  { key: "maple", label: "Maple" },
  { key: "willow", label: "Willow" },
  { key: "elm", label: "Elm" },
  { key: "ash", label: "Ash" },
  { key: "pine", label: "Pine" },
] as const;

export default function BumpChartBasic() {
  return (
    <BumpChart
      data={season}
      index="month"
      series={teams}
      label="Places in the league, by points"
      className="w-full max-w-2xl"
    />
  );
}
