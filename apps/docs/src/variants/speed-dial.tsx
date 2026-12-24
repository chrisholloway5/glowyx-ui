import { FloatingButton } from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type speedDial from "../content/items/speed-dial.ts";

export default function SpeedDialVariant({
  variant,
  shape,
  size,
}: CombinationOf<typeof speedDial>) {
  return (
    // static, so that the button stands in the table and not in a corner of the page.
    <FloatingButton variant={variant} shape={shape} size={size} offset={0} className="static">
      <PlusIcon aria-hidden="true" />
      <span className={shape === "round" ? "sr-only" : undefined}>Create</span>
    </FloatingButton>
  );
}
