import { DumbbellChart } from "glowyx-ui";

const tasks = [
  { task: "Set up a project", beginner: 24, average: 13, expert: 5 },
  { task: "Import data", beginner: 31, average: 19, expert: 8 },
  { task: "Build a report", beginner: 42, average: 27, expert: 12 },
  { task: "Share a report", beginner: 6, average: 5, expert: 4 },
];

export default function DumbbellChartThree() {
  return (
    <DumbbellChart
      data={tasks}
      index="task"
      series={[
        { key: "expert", label: "Expert" },
        { key: "average", label: "Average" },
        { key: "beginner", label: "Beginner" },
      ]}
      size="lg"
      changeLabel="Spread"
      format={{ style: "unit", unit: "minute" }}
      label="Time to finish a task, by experience"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
