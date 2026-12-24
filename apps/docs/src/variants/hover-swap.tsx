import { Button, HoverSwap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type hoverSwap from "../content/items/hover-swap.ts";

export default function HoverSwapVariant({
  direction,
  by,
  content,
}: CombinationOf<typeof hoverSwap>) {
  return (
    <Button variant="outline">
      <HoverSwap
        direction={direction}
        by={by}
        to={content === "other" ? "Let's go" : undefined}
        arrow={content === "arrow"}
      >
        Start free
      </HoverSwap>
    </Button>
  );
}
