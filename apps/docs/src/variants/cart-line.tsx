import {
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  type CartLineProps,
  CartLineQuantity,
  CartLineRemove,
  CartLineTitle,
  MoneyProvider,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cartLine from "../content/items/cart-line.ts";

const states: Record<CombinationOf<typeof cartLine>["state"], Partial<CartLineProps>> = {
  default: {},
  "on sale": {},
  pending: { status: "pending" },
  removed: { status: "removed", onRestore: () => {} },
  unavailable: { status: "unavailable" },
  "read-only": { readOnly: true },
};

export default function CartLineVariant({ density, state }: CombinationOf<typeof cartLine>) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="w-96 max-w-full">
        <CartLine
          render={<div />}
          name="Linen shirt"
          quantity={2}
          density={density}
          {...states[state]}
        >
          <CartLineImage />
          <CartLineTitle />
          <CartLineOptions>
            <CartLineOption label="Size" value="M" />
          </CartLineOptions>
          <CartLineQuantity />
          <CartLinePrice
            value="98.00"
            each="49.00"
            was={state === "on sale" ? "130.00" : undefined}
          />
          <CartLineActions>
            <CartLineRemove />
          </CartLineActions>
        </CartLine>
      </div>
    </MoneyProvider>
  );
}
