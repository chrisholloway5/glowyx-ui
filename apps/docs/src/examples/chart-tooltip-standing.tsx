import { ChartTooltip } from "glowyx-ui";

export default function ChartTooltipStanding() {
  return (
    <div className="@container relative h-48 w-full max-w-md rounded-lg border border-border">
      <span
        className="absolute size-3 -translate-1/2 rounded-full bg-chart-1 forced-colors:bg-[CanvasText]"
        style={{ left: "50%", top: "75%" }}
      />
      <ChartTooltip
        x={50}
        y={75}
        title="Lisbon"
        rows={[
          { label: "Visitors", value: "4,120", color: "var(--chart-1)", swatch: "dot" },
          { label: "Nights", value: "9,870", color: "var(--chart-1)", swatch: "dot" },
        ]}
        note="Estimated"
      />
    </div>
  );
}
