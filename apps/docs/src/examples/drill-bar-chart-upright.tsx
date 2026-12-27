import { DrillBarChart } from "glowyx-ui";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A year of visits as four quarters of three months. */
const year = (name: string, visits: readonly number[]) => ({
  name,
  children: [0, 1, 2, 3].map((quarter) => ({
    name: `Q${quarter + 1}`,
    children: months
      .slice(quarter * 3, quarter * 3 + 3)
      .map((month, i) => ({ name: month, value: visits[quarter * 3 + i] })),
  })),
});

const visits = {
  name: "All years",
  children: [
    year("2022", [310, 290, 350, 420, 510, 640, 720, 760, 540, 430, 340, 380]),
    year("2023", [340, 330, 410, 470, 560, 700, 810, 830, 610, 480, 370, 420]),
    year("2024", [390, 360, 450, 540, 650, 790, 900, 940, 690, 530, 410, 470]),
    year("2025", [430, 410, 520, 610, 720, 880, 990, 1_020, 760, 590, 460, 540]),
  ],
};

export default function DrillBarChartUpright() {
  return (
    <DrillBarChart
      data={visits}
      orientation="vertical"
      sort="none"
      color="var(--chart-3)"
      label="Visits by period"
      valueLabel="Visits"
      className="w-full max-w-lg"
    />
  );
}
