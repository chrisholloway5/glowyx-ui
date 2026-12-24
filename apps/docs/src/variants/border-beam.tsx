import { BorderBeam } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type borderBeam from "../content/items/border-beam.ts";

/** Held still: nine lights at once would be hard to compare, and there is no button to stop them. */
export default function BorderBeamVariant({ width, length }: CombinationOf<typeof borderBeam>) {
  return (
    <div className="relative h-32 w-60 rounded-xl border border-border bg-card">
      <BorderBeam width={width} length={length} paused />
    </div>
  );
}
