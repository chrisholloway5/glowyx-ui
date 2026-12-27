import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "shop-picture",
  title: "Shop Picture",
  description:
    "A photograph of a product, or the drawing that stands in for it, in the same box either way.",
  exports: ["ShopPicture", "ShopPictureOwnProps", "ShopPictureProps"],
} as const satisfies Item;
