import { QuickExit } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type quickExit from "../content/items/quick-exit.ts";

/** In a small window of its own, which keeps the button from the corner of this page. */
export default function QuickExitVariant({
  variant,
  position,
  size,
}: CombinationOf<typeof quickExit>) {
  return (
    <div className="contain-layout h-32 w-64 max-w-full rounded-lg border border-border">
      <QuickExit
        href="https://www.example.org/"
        shortcut={false}
        variant={variant}
        position={position}
        size={size}
      />
    </div>
  );
}
