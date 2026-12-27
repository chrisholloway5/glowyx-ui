import { RadarChart } from "glowyx-ui";

const skills = [
  { skill: "Research", level: 4 },
  { skill: "Interaction design", level: 5 },
  { skill: "Visual design", level: 3 },
  { skill: "Writing", level: 4 },
  { skill: "Prototyping", level: 5 },
  { skill: "Front-end code", level: 2 },
];

export default function RadarChartBasic() {
  return (
    <RadarChart
      data={skills}
      index="skill"
      series={[{ key: "level", label: "Level" }]}
      max={5}
      rings={5}
      label="Skills of Mara Lindqvist, from 1 to 5"
      locale="en-US"
      className="w-full"
    />
  );
}
