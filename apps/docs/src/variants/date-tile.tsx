import { DateTile } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-tile.ts";

export default function DateTileVariant({
  variant,
  tone,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <DateTile
      value={state === "empty" ? null : "2027-03-18"}
      end={state === "range" ? "2027-03-20" : undefined}
      locale="en-GB"
      variant={variant}
      tone={tone}
      size={size}
      muted={state === "muted"}
    />
  );
}
