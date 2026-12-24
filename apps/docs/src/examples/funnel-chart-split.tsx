import { FunnelChart } from "glowyx-ui";

const steps = [
  { step: "Visited", phone: 5200, desktop: 3100 },
  { step: "Signed up", phone: 1900, desktop: 1700 },
  { step: "Created a project", phone: 640, desktop: 1240 },
  { step: "Invited someone", phone: 210, desktop: 720 },
];

export default function FunnelChartSplit() {
  return (
    <FunnelChart
      data={steps}
      index="step"
      series={[
        { key: "phone", label: "Phone" },
        { key: "desktop", label: "Desktop" },
      ]}
      shape="steps"
      label="Getting started by device"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
