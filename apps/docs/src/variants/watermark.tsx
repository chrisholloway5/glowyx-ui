import { Watermark } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/watermark.ts";

export default function WatermarkVariant(look: CombinationOf<typeof item>) {
  return (
    <Watermark
      text="Draft"
      {...look}
      className="h-40 w-64 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm"
    >
      Notes for the spring issue, not yet read by anybody else.
    </Watermark>
  );
}
