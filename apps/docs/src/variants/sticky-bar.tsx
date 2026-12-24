import { StickyBar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stickyBar from "../content/items/sticky-bar.ts";

export default function StickyBarVariant({
  edge,
  variant,
  hideOnScroll,
}: CombinationOf<typeof stickyBar>) {
  const bar = (
    <StickyBar
      edge={edge}
      variant={variant}
      hideOnScroll={hideOnScroll === "on"}
      className={variant === "floating" ? "mx-2 w-auto px-3 py-2" : "px-3 py-2"}
    >
      {hideOnScroll === "on" ? "Leaves on the way down" : "Stays"}
    </StickyBar>
  );
  return (
    <div className="h-40 w-60 max-w-full overflow-y-auto rounded-lg border border-border bg-background text-sm">
      {edge === "top" && <p className="px-3 pt-2 text-muted-foreground">Scroll here</p>}
      {edge === "top" && bar}
      <a href="#page" className="block h-72 px-3 py-2 text-muted-foreground">
        The page
      </a>
      {edge === "bottom" && bar}
      {edge === "bottom" && <p className="px-3 pb-2 text-muted-foreground">The end</p>}
    </div>
  );
}
