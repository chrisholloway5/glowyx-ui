"use client";

import { CartDrawerButton } from "@/components/cart-drawer/cart-drawer-button";
import { pages } from "@/content/pages";
import { useTill } from "./till";

/** The basket in the header: how many things are in it, and the drawer with them. */
export function BasketButton() {
  const till = useTill();
  const { basket, items, known, count, failed, ask, country, sums, added, isOpen, setOpen } = till;
  return (
    <CartDrawerButton
      cart={{
        items: known ? items : undefined,
        added,
        status: failed && count > 0 ? "error" : "ready",
        onRetry: ask,
        onQuantityChange: basket.setQuantity,
        onRemove: basket.remove,
        onRestore: ({ id, quantity }) => basket.putBack(id, quantity),
      }}
      open={isOpen}
      onOpenChange={setOpen}
      look="floating"
      freeFrom={sums.savings.length > 0 ? null : (country.ways[0]?.freeFrom ?? null)}
      checkout={{ label: pages.checkout.title, href: pages.checkout.href }}
      currency={country.currency}
    />
  );
}
