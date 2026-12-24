import { PieChart } from "glowyx-ui";

const hours = [
  { project: "Website", hours: 96 },
  { project: "Mobile app", hours: 74 },
  { project: "Support", hours: 41 },
  { project: "Onboarding guide", hours: 38 },
  { project: "Billing", hours: 33 },
  { project: "Research", hours: 12 },
  { project: "Hiring", hours: 11 },
  { project: "Accounts", hours: 9 },
  { project: "Office move", hours: 7 },
  { project: "Training", hours: 6 },
  { project: "Press", hours: 3 },
];

export default function PieChartMany() {
  return (
    <PieChart
      data={hours}
      index="project"
      series={{ key: "hours", label: "Hours" }}
      sort="value"
      labels="legend"
      otherLabel="Six smaller projects"
      label="Hours by project"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
