import { cn } from "cn";
import type { Sample } from "./class-file.ts";

const plates: Record<Sample, string> = {
  // An edge of the page's own, so that a shadow has something to fall from in dark mode too.
  box: "rounded-lg border border-border bg-card",
  fill: "rounded-lg",
  shape: "bg-linear-to-br from-glow-1 to-glow-2",
  text: "flex items-center justify-center font-extrabold text-2xl",
  motion: "rounded-lg bg-primary",
  chart: "flex items-end gap-0.5",
};

const heights = ["h-2/5", "h-3/5", "h-1/2", "h-4/5", "h-full", "h-3/4", "h-2/3"];

/** One class of a style, on what shows it best. Only to look at: its name stands beside it. */
export function Swatch({
  name,
  sample,
  className,
}: {
  name: string;
  sample: Sample;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cn("block", plates[sample], name, className)}>
      {sample === "text" ? "Glow" : null}
      {sample === "chart"
        ? heights.map((height, at) => (
            <span
              key={height}
              className={cn("flex-1 rounded-t-xs", height)}
              // A palette of five leaves the last two out.
              style={{ background: `var(--chart-${at + 1}, transparent)` }}
            />
          ))
        : null}
    </span>
  );
}
