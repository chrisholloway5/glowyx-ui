import { Heatmap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type heatmap from "../content/items/heatmap.ts";

const columns = [
  { key: "a", label: "Mon" },
  { key: "b", label: "Tue" },
  { key: "c", label: "Wed" },
  { key: "d", label: "Thu" },
  { key: "e", label: "Fri" },
] as const;
const numbers = [
  { team: "Mornings", a: 4, b: 21, c: 38, d: 55, e: 96 },
  { team: "Afternoons", a: 82, b: 64, c: 12, d: 0, e: 47 },
  { team: "Evenings", a: 29, b: 73, c: 90, d: 33, e: 8 },
];
const kinds = [
  { key: "full", label: "Full", mark: "F" },
  { key: "half", label: "Half", mark: "H", color: "var(--chart-4)" },
  { key: "off", label: "Off", mark: "O", color: "var(--chart-2)" },
];
const shifts = [
  { team: "Mornings", a: "full", b: "full", c: "half", d: "off", e: "full" },
  { team: "Afternoons", a: "half", b: "off", c: "full", d: "full", e: "off" },
  { team: "Evenings", a: "off", b: "half", c: "off", d: "half", e: "half" },
];

export default function HeatmapVariant({
  scale,
  mark,
  steps,
  size,
  totals,
}: CombinationOf<typeof heatmap>) {
  const common = {
    index: "team",
    series: columns,
    mark,
    size,
    totals,
    label: "How full each shift is",
    locale: "en-US",
    className: "w-120 max-w-full",
  } as const;
  if (scale === "categories") return <Heatmap {...common} data={shifts} categories={kinds} />;
  return <Heatmap {...common} data={numbers} scale={{ type: scale, steps, midpoint: 50 }} />;
}
