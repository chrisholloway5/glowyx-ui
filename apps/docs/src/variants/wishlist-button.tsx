import { WishlistButton, WishlistMenu } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type wishlistButton from "../content/items/wishlist-button.ts";

export default function WishlistButtonVariant({
  lists,
  state,
  ...look
}: CombinationOf<typeof wishlistButton>) {
  const saved = state === "saved";
  const shared = { ...look, itemName: "Linen shirt", disabled: state === "disabled" };
  if (lists === "one list") return <WishlistButton {...shared} defaultSaved={saved} />;
  return <WishlistMenu {...shared} lists={[{ id: "home", name: "Home", has: saved }]} />;
}
