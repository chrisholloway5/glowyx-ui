import {
  Button,
  Cart,
  CartFooter,
  CartHeader,
  type CartItem,
  CartLine,
  CartLineTitle,
  CartList,
  MoneyProvider,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cart from "../content/items/cart.ts";

type Variant = CombinationOf<typeof cart>;

const nothing = () => {};

const bowl: CartItem = { id: "bowl", name: "Oat bowl", quantity: 2, price: "16.00" };
const spoon: CartItem = { id: "spoon", name: "Olive wood spoon", quantity: 1, price: "9.50" };

const states: Record<Variant["state"], Pick<Parameters<typeof Cart>[0], "items" | "status">> = {
  filled: { items: [bowl, spoon] },
  loading: { items: undefined, status: "loading" },
  updating: { items: [bowl, spoon], status: "updating" },
  // What isn't counted any more, as once somebody has taken it out.
  "with a removed line": { items: [bowl, { ...spoon, unavailable: true }] },
  failed: { items: undefined, status: "error" },
  empty: { items: [] },
};

export default function CartVariant({ layout, state }: Variant) {
  const cart = (
    <Cart
      layout={layout}
      headingLevel={3}
      onQuantityChange={nothing}
      onRemove={nothing}
      onRestore={nothing}
      onRetry={nothing}
      {...states[state]}
    >
      <CartHeader />
      <CartList>
        {state === "with a removed line"
          ? (item, line) =>
              item.id === spoon.id ? (
                <CartLine {...line.lineProps} status="removed" onRestore={nothing}>
                  <CartLineTitle />
                </CartLine>
              ) : undefined
          : undefined}
      </CartList>
      <CartFooter>
        <Button>Check out</Button>
      </CartFooter>
    </Cart>
  );
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="w-96 max-w-full">
        {layout === "panel" ? (
          <div className="flex max-h-[28rem] flex-col overflow-clip rounded-xl border border-border bg-card">
            {cart}
          </div>
        ) : (
          cart
        )}
      </div>
    </MoneyProvider>
  );
}
