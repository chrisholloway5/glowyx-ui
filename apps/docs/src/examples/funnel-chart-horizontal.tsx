import { FunnelChart } from "glowyx-ui";

const stages = [
  { stage: "Applied", people: 184 },
  { stage: "First call", people: 62 },
  { stage: "Task", people: 31 },
  { stage: "Interview", people: 14 },
  { stage: "Offer", people: 4 },
  { stage: "Hired", people: 3 },
];

export default function FunnelChartHorizontal() {
  return (
    <FunnelChart
      data={stages}
      index="stage"
      series={{ key: "people", label: "Applicants" }}
      shape="smooth"
      orientation="horizontal"
      label="Hiring for the support team"
      locale="en-US"
      className="w-full max-w-3xl"
    />
  );
}
