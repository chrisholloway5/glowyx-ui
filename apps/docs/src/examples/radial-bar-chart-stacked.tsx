import { RadialBarChart } from "glowyx-ui";

const teams = [
  { team: "Design", done: 14, started: 6 },
  { team: "Website", done: 11, started: 9 },
  { team: "Apps", done: 7, started: 5 },
];

export default function RadialBarChartStacked() {
  return (
    <RadialBarChart
      data={teams}
      index="team"
      series={[
        { key: "done", label: "Done" },
        { key: "started", label: "Started" },
      ]}
      max={24}
      sweep={180}
      thickness="thick"
      label="Tasks by team"
      showLabel
      description="A full arc is 24 tasks."
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
