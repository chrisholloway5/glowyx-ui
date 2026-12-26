"use client";

import type { CouponAnswer, CouponCode, GiftOptionsValue, MoneyAmount } from "glowyx-ui";
import { useState } from "react";
import type { CartPageDiscount, CartPageItem } from "./cart-page-data";
import { type CartPageAmounts, goodsIn, savingOf } from "./cart-page-sums";

/** What the page needs of a cart. Yours comes from your shop system. */
export interface CartPageCart {
  /** Undefined until you know them. */
  items: readonly CartPageItem[] | null | undefined;
  saved?: readonly CartPageItem[] | undefined;
  /** The codes that count now, each with what it takes off. */
  codes?: readonly CouponCode[] | undefined;
  /** What your server has worked out. Without it the page adds up by itself, with what each code takes off. */
  amounts?: CartPageAmounts | undefined;
  /** `"updating"` while your server works out new amounts. */
  status?: "ready" | "loading" | "updating" | "error" | undefined;
  onRetry?: (() => void) | undefined;
  /** Each may return a promise. When it is rejected, the line goes back and says so. */
  onQuantityChange?: ((id: string, quantity: number) => void | Promise<void>) | undefined;
  onRemove?: ((id: string) => void | Promise<void>) | undefined;
  onRestore?: ((item: CartPageItem) => void | Promise<void>) | undefined;
  onSave?: ((id: string) => void | Promise<void>) | undefined;
  onMoveToCart?: ((id: string) => void | Promise<void>) | undefined;
  onSavedRemove?: ((id: string) => void | Promise<void>) | undefined;
  onSavedRestore?: ((item: CartPageItem) => void | Promise<void>) | undefined;
  onApplyCode?: ((code: string) => CouponAnswer | Promise<CouponAnswer>) | undefined;
  onRemoveCode?: ((code: string) => void) | undefined;
  /** What was chosen for a gift, when your cart keeps it. Without it the page does, until it is left. */
  gift?: GiftOptionsValue | undefined;
  onGiftChange?: ((gift: GiftOptionsValue) => void) | undefined;
}

const without = (id: string) => (items: readonly CartPageItem[]) =>
  items.filter((item) => item.id !== id);

/** Puts something in, or adds to what is there of it. */
const withItem = (item: CartPageItem) => (items: readonly CartPageItem[]) =>
  items.some(({ id }) => id === item.id)
    ? items.map((one) =>
        one.id === item.id
          ? { ...one, quantity: Math.min(one.quantity + item.quantity, one.max ?? Infinity) }
          : one,
      )
    : [...items, item];

/** A cart that keeps itself, so that the page can be tried out. */
export function useSampleCart(
  start: { items: readonly CartPageItem[]; saved: readonly CartPageItem[] },
  {
    discounts,
    currency,
    formatted,
    labels,
  }: {
    discounts: readonly CartPageDiscount[];
    currency: string;
    formatted: (amount: MoneyAmount) => string;
    labels: {
      codeRefused: string;
      codeFrom: (sum: string) => string;
      codeLabel: (percent: number) => string;
    };
  },
): CartPageCart & { discounts: readonly CartPageDiscount[] } {
  const [items, setItems] = useState(start.items);
  const [saved, setSaved] = useState(start.saved);
  const [used, setUsed] = useState<readonly CartPageDiscount[]>([]);
  const goods = goodsIn(items, currency);

  return {
    items,
    saved,
    discounts: used,
    codes: used.map((discount) => {
      const saving = savingOf(discount, goods, currency);
      return {
        code: discount.code,
        label: labels.codeLabel(discount.percent),
        saving,
        error: saving === null ? labels.codeFrom(formatted(discount.least ?? "0")) : undefined,
      };
    }),
    onQuantityChange: (id, quantity) =>
      setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item))),
    onRemove: (id) => setItems(without(id)),
    onRestore: (item) => setItems(withItem(item)),
    onSave(id) {
      const item = items.find((one) => one.id === id);
      if (!item) return;
      setItems(without(id));
      setSaved(withItem(item));
    },
    onMoveToCart(id) {
      const item = saved.find((one) => one.id === id);
      if (!item) return;
      setSaved(without(id));
      setItems(withItem(item));
    },
    onSavedRemove: (id) => setSaved(without(id)),
    onSavedRestore: (item) => setSaved(withItem(item)),
    onApplyCode(code) {
      const found = discounts.find((one) => one.code.toLowerCase() === code.toLowerCase());
      if (!found) return { error: labels.codeRefused };
      if (savingOf(found, goods, currency) === null) {
        return { error: labels.codeFrom(formatted(found.least ?? "0")) };
      }
      setUsed([...used.filter((one) => one.code !== found.code), found]);
    },
    onRemoveCode: (code) => setUsed(used.filter((one) => one.code !== code)),
  };
}
