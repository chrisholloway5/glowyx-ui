import { CartFillIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cartFillIcon from "../content/items/cart-fill-icon.ts";

const counts = { empty: 0, some: 4, full: 6 };

export default function CartFillIconVariant({
  level,
  ...props
}: CombinationOf<typeof cartFillIcon>) {
  return <CartFillIcon count={counts[level]} {...props} />;
}
