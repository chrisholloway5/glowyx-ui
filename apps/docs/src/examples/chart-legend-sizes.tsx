import { ChartSizeLegend } from "glowyx-ui";

export default function ChartLegendSizes() {
  return (
    <ChartSizeLegend
      label="Population in millions"
      sizes={[
        { size: 14, label: "1" },
        { size: 32, label: "5" },
        { size: 48, label: "12" },
      ]}
    />
  );
}
