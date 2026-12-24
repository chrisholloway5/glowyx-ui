import { MirrorBarChart } from "glowyx-ui";

const staff = [
  { team: "Customer service", part: 46, full: 118 },
  { team: "Warehouse", part: 61, full: 94 },
  { team: "Shops", part: 137, full: 82 },
  { team: "Product and design", part: 12, full: 49 },
  { team: "Office", part: 23, full: 31 },
];

export default function MirrorBarChartPercent() {
  return (
    <MirrorBarChart
      data={staff}
      index="team"
      sides={[
        { key: "part", label: "Part time" },
        { key: "full", label: "Full time" },
      ]}
      measure="percent"
      labels="values"
      names="start"
      label="Staff by team and contract, in shares of everybody"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
