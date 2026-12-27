"use client";

import { CartButton, useAnnounce } from "glowyx-ui";
import { useEffect, useRef } from "react";
import { labels as ourLabels } from "./site-header-shop-data";

export interface HeaderCartProps {
  count?: number | undefined;
  href: string;
  onOpen?: (() => void) | undefined;
  /** Whether a new count is read out. */
  announced: boolean;
  labels?: Partial<typeof ourLabels> | undefined;
}

/** The way to the cart, with how much is in it. */
export function HeaderCart({ count, href, onOpen, announced, labels: ownLabels }: HeaderCartProps) {
  const labels = { ...ourLabels, ...ownLabels };
  // Long enough for somebody who presses "Add" three times to hear it once.
  const { announce, region } = useAnnounce({ delay: 1000 });
  const before = useRef(count);
  const name = labels.cartName(count);
  useEffect(() => {
    const was = before.current;
    before.current = count;
    // Not when the page has only just learnt what is in the cart.
    if (announced && was !== undefined && count !== undefined && was !== count) announce(name);
  }, [count, name, announced, announce]);

  const look = {
    count,
    shape: "label",
    labels: { cart: labels.cart, name: labels.cartName },
    className:
      "h-auto min-h-11 min-w-11 flex-col gap-1 rounded-md px-2 py-1.5 font-medium text-xs/4 max-lg:*:data-[slot=cart-button-label]:sr-only",
  } as const;
  return (
    <>
      {onOpen ? (
        <CartButton {...look} onClick={onOpen} aria-haspopup="dialog" />
      ) : (
        <CartButton {...look} render={<a href={href} />} />
      )}
      {region}
    </>
  );
}
