import { ChartExport, DonutChart } from "glowyx-ui";

const energy = [
  { source: "Wind", share: 31.4 },
  { source: "Solar", share: 22.8 },
  { source: "Water", share: 17.1 },
  { source: "Gas", share: 16.3 },
  { source: "Other", share: 12.4 },
];

export default function ChartExportEverything() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <DonutChart
        data={energy}
        index="source"
        series={{ key: "share", label: "Share in percent" }}
        label="Where our power came from"
        className="w-full"
        locale="en-US"
      />
      <ChartExport
        data={energy}
        trigger="text"
        variant="outline"
        formats={["png", "svg", "csv", "copy-image", "copy-data", "print"]}
        fileName="power-2026"
        source="Source: our own meters, January to November 2026"
      />
    </div>
  );
}
