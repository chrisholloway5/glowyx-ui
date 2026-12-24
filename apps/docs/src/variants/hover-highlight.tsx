import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type hoverHighlight from "../content/items/hover-highlight.ts";

export default function HoverHighlightVariant({
  variant,
  state,
}: CombinationOf<typeof hoverHighlight>) {
  return (
    <HoverHighlight variant={variant} value={state === "current" ? "Team" : null}>
      <div className="flex">
        {["Projects", "Team"].map((name) => (
          <HoverHighlightItem key={name} value={name} className="rounded-lg px-3 py-2 text-sm">
            {name}
          </HoverHighlightItem>
        ))}
      </div>
    </HoverHighlight>
  );
}
