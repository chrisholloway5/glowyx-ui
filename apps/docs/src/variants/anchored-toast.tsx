"use client";

import { AnchoredToaster, Button, useAnchoredToast } from "glowyx-ui";
import { PinIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type anchoredToast from "../content/items/anchored-toast.ts";

/** The button, named after its message: three of them at most show at once. */
export default function AnchoredToastVariant({
  tone,
  side,
  icon,
}: CombinationOf<typeof anchoredToast>) {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>({ side });
  const own = tone === "default" ? <PinIcon aria-hidden="true" /> : undefined;
  const label = [tone, side, ...(icon === "with" ? ["icon"] : [])].join(", ");
  return (
    <>
      <Button
        ref={anchorRef}
        variant="outline"
        size="sm"
        onClick={() =>
          show(tone === "error" ? "Not pinned" : "Pinned", {
            tone,
            icon: icon === "with" ? own : false,
          })
        }
      >
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </Button>
      {/* Your app has one, in its root layout. Of several on a page only the first shows anything. */}
      <AnchoredToaster />
    </>
  );
}
