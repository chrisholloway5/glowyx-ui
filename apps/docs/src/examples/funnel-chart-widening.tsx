import { FunnelChart } from "glowyx-ui";

const steps = [
  { step: "Invited", people: 240 },
  { step: "Registered", people: 150 },
  { step: "Came on the day", people: 190 },
  { step: "Gave feedback", people: 58 },
];

export default function FunnelChartWidening() {
  return (
    <FunnelChart
      data={steps}
      index="step"
      series={{ key: "people", label: "Guests" }}
      shape="smooth"
      align="start"
      gainLabel="{count} came without registering"
      label="Open day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
