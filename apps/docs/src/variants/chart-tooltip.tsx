import { ChartTooltip, ChartTooltipDelta, ChartTooltipRow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartTooltip from "../content/items/chart-tooltip.ts";

const plans = [
  { label: "Team", now: 520, before: 470 },
  { label: "Free", now: 910, before: 950 },
];

export default function ChartTooltipVariant({
  placement,
  content,
}: CombinationOf<typeof chartTooltip>) {
  return (
    <div className="@container relative h-40 w-88 max-w-[calc(100vw-3rem)] rounded-md border border-border">
      <span
        className="absolute size-2.5 -translate-1/2 rounded-full bg-chart-1 forced-colors:bg-[CanvasText]"
        style={{ left: "25%", top: "80%" }}
      />
      <ChartTooltip x={25} y={80} placement={placement} title="March">
        {plans.map(({ label, now, before }, index) => (
          <ChartTooltipRow
            key={label}
            item={{
              label,
              value: now,
              index,
              swatch: "line",
              note:
                content === "compared" ? (
                  <ChartTooltipDelta value={now} base={before} locale="en-US" />
                ) : undefined,
            }}
          />
        ))}
        {content === "with total" ? (
          <ChartTooltipRow item={{ label: "Total", value: "1,430" }} total />
        ) : null}
      </ChartTooltip>
    </div>
  );
}
