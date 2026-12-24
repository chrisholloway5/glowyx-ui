import { GridPattern } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type gridPattern from "../content/items/grid-pattern.ts";

/** Held still: six lights at once would be hard to compare, and there is no button to stop them. */
export default function GridPatternVariant({ variant, gap }: CombinationOf<typeof gridPattern>) {
  return (
    <div className="relative isolate h-40 w-60 overflow-hidden rounded-lg border border-border">
      <GridPattern variant={variant} gap={gap} quiet={false} paused />
    </div>
  );
}
