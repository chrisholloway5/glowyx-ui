import { SlopeChart } from "glowyx-ui";

const branches = [
  { branch: "Harbour Street", before: 14.2, after: 11.8 },
  { branch: "Old Mill", before: 11.6, after: 12.1 },
  { branch: "Station", before: 18.4, after: 9.3 },
  { branch: "University", before: 9.7, after: 8.6 },
  { branch: "Riverside", before: 12.9, after: 13.7 },
  { branch: "Market Square", before: 16.1, after: 14.9 },
  { branch: "Airport", before: 7.8, after: 7.2 },
];

export default function SlopeChartHighlight() {
  return (
    <SlopeChart
      data={branches}
      index="branch"
      columns={[
        { key: "before", label: "Before" },
        { key: "after", label: "After" },
      ]}
      highlight="Station"
      goodWhen="down"
      format={{ style: "unit", unit: "minute", minimumFractionDigits: 1 }}
      label="Waiting time before and after the second counter opened"
      className="w-full max-w-lg"
    />
  );
}
