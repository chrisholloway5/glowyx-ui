import { AddToCartButton, type AddToCartButtonProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addToCartButton from "../content/items/add-to-cart-button.ts";

const onUnavailablePress = () => {};

const states: Record<CombinationOf<typeof addToCartButton>["state"], AddToCartButtonProps> = {
  idle: {},
  pending: { status: "pending" },
  added: { status: "added" },
  error: { status: "error" },
  choose: { availability: "choose", onUnavailablePress },
  "pre-order": { availability: "pre-order" },
  "sold out": { availability: "sold-out" },
  "notify me": { availability: "sold-out", onUnavailablePress },
  "in the cart": { quantity: 2, onQuantityChange: () => {} },
};

export default function AddToCartButtonVariant({
  state,
  ...props
}: CombinationOf<typeof addToCartButton>) {
  return <AddToCartButton {...props} {...states[state]} itemName="Linen shirt" />;
}
