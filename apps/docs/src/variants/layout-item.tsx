import { LayoutItem, Stack } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type layoutItem from "../content/items/layout-item.ts";

const box = "rounded-md border px-2 py-1 text-center text-xs";

export default function LayoutItemVariant({
  width,
  height,
  place,
}: CombinationOf<typeof layoutItem>) {
  return (
    <Stack
      direction="row"
      gap={2}
      padding={2}
      width="12rem"
      height="7rem"
      className="rounded-lg border border-border border-dashed"
    >
      <LayoutItem
        width={width === "fixed" ? 18 : width}
        height={height === "fixed" ? 12 : height}
        place={place === "none" ? undefined : place}
        inset={2}
        className={`${box} border-primary/30 bg-primary/10`}
      >
        Item
      </LayoutItem>
      {place === "none" && (
        <LayoutItem height="hug" className={`${box} border-border text-muted-foreground`}>
          Next
        </LayoutItem>
      )}
    </Stack>
  );
}
