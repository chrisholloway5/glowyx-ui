import { CartButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cartButton from "../content/items/cart-button.ts";

const counts = { empty: 0, filled: 3, "over the limit": 120, busy: 3 };

export default function CartButtonVariant({ state, ...props }: CombinationOf<typeof cartButton>) {
  return <CartButton {...props} locale="en-IE" count={counts[state]} busy={state === "busy"} />;
}
