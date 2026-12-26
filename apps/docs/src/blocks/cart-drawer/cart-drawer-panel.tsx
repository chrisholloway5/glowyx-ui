"use client";

import { cn } from "cn";
import {
  buttonVariants,
  Cart,
  CartEmpty,
  CartFooter,
  CartHeader,
  type CartItem,
  CartList,
  CartTitle,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  FreeShippingMeter,
  multiplyMoney,
  sumMoney,
} from "glowyx-ui";
import { type MouseEvent, type ReactNode, useRef } from "react";
import { useBackCloses } from "./cart-drawer-back";
import {
  checkout as ourCheckout,
  currency as ourCurrency,
  freeFrom as ourFreeFrom,
  labels as ourLabels,
  locale as ourLocale,
  whole as ourWhole,
} from "./cart-drawer-data";

/** What the drawer needs of a cart. Yours comes from your shop system, and is the same on every page. */
export interface CartDrawerCart {
  /** Undefined until you know them. */
  items: readonly CartItem[] | null | undefined;
  /** The id of what was put in last. It is marked for a moment as the drawer opens. */
  added?: string | undefined;
  /** `"updating"` while your server works out new amounts. */
  status?: "ready" | "loading" | "updating" | "error" | undefined;
  onRetry?: (() => void) | undefined;
  /** Each may return a promise. When it is rejected, the line goes back and says so. */
  onQuantityChange?: ((id: string, quantity: number) => void | Promise<void>) | undefined;
  onRemove?: ((id: string) => void | Promise<void>) | undefined;
  onRestore?: ((item: CartItem) => void | Promise<void>) | undefined;
}

export interface CartDrawerPanelProps {
  cart: CartDrawerCart;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** At the edge of the window, or a little away from it. Default `"edge"`. */
  look?: "edge" | "floating" | undefined;
  /** From this sum of goods on, sending costs nothing. */
  freeFrom?: string | null | undefined;
  checkout?: { label: string; href: string } | undefined;
  /** The page with all of the cart. */
  whole?: { label: string; href: string } | null | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  /** The button that opens it: a `DrawerTrigger`. */
  children?: ReactNode | undefined;
}

/** What the lines come to that can be ordered. */
const goodsIn = (items: readonly CartItem[], currency: string) =>
  sumMoney(
    items
      .filter(({ quantity, unavailable }) => quantity > 0 && !unavailable)
      .map(({ price, quantity, total }) => total ?? multiplyMoney(price, quantity, currency)),
    currency,
  );

const linkButton = (variant: "default" | "ghost") =>
  cn(
    buttonVariants({ variant, size: variant === "default" ? "lg" : "default" }),
    "h-auto min-w-0 max-w-full shrink whitespace-normal text-center wrap-anywhere py-2",
    variant === "default" ? "min-h-11" : "min-h-10",
  );

/** The cart in a drawer. Set it into the header of your pages, around the button that opens it. */
export function CartDrawerPanel({
  cart,
  open,
  onOpenChange,
  look = "edge",
  freeFrom = ourFreeFrom,
  checkout = ourCheckout,
  whole = ourWhole,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  children,
}: CartDrawerPanelProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const goods = goodsIn(cart.items ?? [], currency);
  const canOrder = cart.items?.some(({ quantity, unavailable }) => quantity > 0 && !unavailable);
  const note = canOrder === false ? labels.nothing : undefined;
  const isFree =
    freeFrom !== null &&
    Number(sumMoney([goods, multiplyMoney(freeFrom, -1, currency)], currency)) >= 0;
  const title = useRef<HTMLHeadingElement>(null);
  const leaveHistory = useBackCloses(open, () => onOpenChange(false));

  /** Takes the drawer's step out of the history before a link is followed, and closes it behind that. */
  const isAgain = useRef(false);
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    const isOwnTab =
      event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (!isOwnTab || event.defaultPrevented) return;
    const link = event.currentTarget;
    if (!isAgain.current) {
      const goOn = () => {
        isAgain.current = true;
        link.click();
        isAgain.current = false;
      };
      if (leaveHistory(goOn)) return event.preventDefault();
    }
    // After the browser or the router has set off.
    setTimeout(() => onOpenChange(false));
  };

  return (
    <Drawer open={open} onOpenChange={(next) => onOpenChange(next)}>
      {children}
      <DrawerContent
        scroll="body"
        variant={look}
        closeLabel={labels.close}
        // The title and not the first button: who opens it hears first how much is in it.
        initialFocus={title}
        className="[--glowyx-drawer-size:28rem]"
      >
        <Cart
          layout="panel"
          // The drawer around it has the name.
          role="group"
          items={cart.items}
          added={cart.added}
          status={cart.status}
          onRetry={cart.onRetry}
          onQuantityChange={cart.onQuantityChange}
          onRemove={cart.onRemove}
          onRestore={cart.onRestore}
          currency={currency}
          locale={locale}
          labels={labels.cart}
        >
          <CartHeader>
            <CartTitle ref={title} tabIndex={-1} render={<DrawerTitle />} />
            {freeFrom !== null && cart.items && cart.items.length > 0 && (
              <FreeShippingMeter
                size="sm"
                // To the edge of the lines: only the title has to keep clear of the button that closes.
                className="-me-10 basis-[calc(100%+2.5rem)]"
                value={goods}
                goal={freeFrom}
                currency={currency}
                locale={locale}
                labels={labels.meter}
              />
            )}
          </CartHeader>
          <CartList />
          <CartEmpty>
            <DrawerClose className={linkButton("default")}>{labels.goOn}</DrawerClose>
          </CartEmpty>
          <CartFooter note={note ?? (isFree ? labels.noteFree : labels.note)}>
            {canOrder && (
              <a href={checkout.href} onClick={follow} className={linkButton("default")}>
                <span className="min-w-0">{checkout.label}</span>
              </a>
            )}
            {whole && (
              <a href={whole.href} onClick={follow} className={linkButton("ghost")}>
                <span className="min-w-0">{whole.label}</span>
              </a>
            )}
          </CartFooter>
        </Cart>
      </DrawerContent>
    </Drawer>
  );
}
