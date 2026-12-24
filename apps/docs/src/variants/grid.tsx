import { Grid } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type grid from "../content/items/grid.ts";

const box = "rounded-sm border border-primary/30 bg-primary/10";
// Heights of their own, so that every alignment shows, and the second row is lower than the first.
const heights = ["h-12", "h-6", "h-8"];
const names = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];

export default function GridVariant({ columns, rowHeight, align }: CombinationOf<typeof grid>) {
  const count = columns === 1 ? 2 : columns === 12 ? 12 : columns + 1;
  return (
    <Grid
      columns={columns}
      rowHeight={rowHeight}
      align={align}
      gap={columns > 4 ? 1 : 2}
      padding={2}
      width="13.5rem"
      className="rounded-lg border border-border border-dashed"
    >
      {names.slice(0, count).map((name, i) => (
        <div
          key={name}
          className={`${box} ${align === "stretch" ? "min-h-6" : i < columns ? heights[i % 3] : "h-4"}`}
        >
          {align === "stretch" && i === 0 ? <div className="h-12" /> : null}
        </div>
      ))}
    </Grid>
  );
}
