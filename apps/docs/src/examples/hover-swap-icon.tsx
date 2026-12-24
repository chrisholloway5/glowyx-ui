import { Button, HoverSwap } from "glowyx-ui";
import { ShoppingBasket } from "lucide-react";

export default function HoverSwapIcon() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button aria-label="Add to basket" variant="outline">
        <HoverSwap to="Add to basket">
          <ShoppingBasket />
        </HoverSwap>
      </Button>
      <Button>
        <HoverSwap direction="start" to={<ShoppingBasket />}>
          Add to basket
        </HoverSwap>
      </Button>
    </div>
  );
}
