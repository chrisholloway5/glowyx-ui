"use client";

import {
  AddToCartButton,
  CartButton,
  type CartItem,
  DrawerTrigger,
  Image,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardMedia,
  ProductCardTitle,
  type SectionProps,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import {
  currency as ourCurrency,
  goods as ourGoods,
  items as ourItems,
  labels as ourLabels,
  locale as ourLocale,
} from "./cart-drawer-data";
import {
  type CartDrawerCart,
  CartDrawerPanel,
  type CartDrawerPanelProps,
} from "./cart-drawer-panel";

export interface CartDrawerGoodsProps
  extends Pick<
    CartDrawerPanelProps,
    "look" | "freeFrom" | "checkout" | "whole" | "currency" | "locale" | "labels"
  > {
  /** What stands on the page and can be put in. */
  goods?: readonly CartItem[] | undefined;
  /** What the sample cart begins with. */
  items?: readonly CartItem[] | undefined;
  /**
   * Whether it opens when something is put in: only for the first thing of a visit, each time, or never.
   * Default `"first"`, as the button's number is enough for the ones that follow.
   */
  openOnAdd?: "first" | "always" | "never" | undefined;
  /** Your own cart, with what changes it. It takes the place of the sample. */
  cart?: (CartDrawerCart & { onAdd: (item: CartItem) => unknown }) | undefined;
  headingLevel?: SectionProps["headingLevel"];
  /** The title of the section, beside which the button stands. */
  children?: ReactNode | undefined;
}

/** A cart that keeps itself, so that the drawer can be tried out. The last thing put in stands on top. */
function useSampleCart(start: readonly CartItem[]) {
  const [items, setItems] = useState(start);
  const [added, setAdded] = useState<string>();
  const putIn = (item: CartItem) =>
    setItems((last) => {
      const there = last.find(({ id }) => id === item.id);
      if (!there) return [item, ...last];
      const quantity = Math.min(there.quantity + item.quantity, item.max ?? Infinity);
      return last.map((one) => (one === there ? { ...one, quantity } : one));
    });
  return {
    items,
    added,
    onAdd(item: CartItem) {
      putIn(item);
      setAdded(item.id);
    },
    onQuantityChange: (id: string, quantity: number) =>
      setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item))),
    onRemove: (id: string) => setItems((last) => last.filter((item) => item.id !== id)),
    onRestore: putIn,
  };
}

/** Pieces, not lines. What is weighed counts as one. */
const piecesIn = (items: readonly CartItem[]) =>
  items
    .filter(({ unavailable }) => !unavailable)
    .reduce((sum, { quantity, unit }) => sum + (unit === undefined ? quantity : 1), 0);

/** The goods, the button with the number, and the drawer that both open. */
export function CartDrawerGoods({
  goods = ourGoods,
  items = ourItems,
  openOnAdd = "first",
  cart: ownCart,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
  children,
  ...panel
}: CartDrawerGoodsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const sample = useSampleCart(items);
  const cart = ownCart ?? sample;
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const openChange = (next: boolean) => {
    setOpen(next);
    if (next) setHasOpened(true);
  };
  const level = Math.min(headingLevel + 1, 6) as 3;

  return (
    <MoneyProvider currency={currency} locale={locale}>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 grow basis-40">{children}</div>
        <CartDrawerPanel
          cart={cart}
          open={open}
          onOpenChange={openChange}
          currency={currency}
          locale={locale}
          labels={ownLabels}
          {...panel}
        >
          <DrawerTrigger
            render={
              <CartButton
                variant="outline"
                size="lg"
                count={cart.items ? piecesIn(cart.items) : undefined}
                labels={labels.opener}
              />
            }
          />
        </CartDrawerPanel>
      </div>
      {goods.length > 0 && (
        <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-8 p-0 @3xs:grid-cols-2 @3xl:grid-cols-4">
          {goods.map((item) => {
            const inCart = cart.items?.find(({ id }) => id === item.id)?.quantity ?? 0;
            const isAll = item.unavailable || (item.max !== undefined && inCart >= item.max);
            return (
              <li key={item.id} className="min-w-0">
                <ProductCard size="sm">
                  <ProductCardBody>
                    <ProductCardTitle headingLevel={level} href={item.href ?? ""}>
                      {item.name}
                    </ProductCardTitle>
                  </ProductCardBody>
                  <ProductCardFooter className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <Price value={item.price} was={item.was} size="sm" />
                    <AddToCartButton
                      size="sm"
                      variant="outline"
                      itemName={item.name}
                      availability={isAll ? "sold-out" : "available"}
                      onAdd={async () => {
                        await cart.onAdd({ ...item, quantity: 1 });
                        if (openOnAdd === "always" || (openOnAdd === "first" && !hasOpened)) {
                          openChange(true);
                        }
                      }}
                      labels={labels.add}
                    />
                  </ProductCardFooter>
                  <ProductCardMedia ratio={1}>
                    {typeof item.image === "string" ? (
                      <Image src={item.image} alt="" ratio="square" />
                    ) : (
                      item.image
                    )}
                  </ProductCardMedia>
                </ProductCard>
              </li>
            );
          })}
        </ul>
      )}
    </MoneyProvider>
  );
}
