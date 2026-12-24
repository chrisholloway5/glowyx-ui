"use client";

import { cn } from "cn";
import {
  LoaderCircleIcon,
  type LucideIcon,
  ShoppingBagIcon,
  ShoppingBasketIcon,
  ShoppingCartIcon,
} from "lucide-react";
import {
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Button, type ButtonProps } from "./button.js";

export interface CartButtonLabels {
  /** The word beside the icon with `shape="label"`. Default "Cart". */
  cart: string;
  /**
   * The button's name, which has to say all that is seen. `count` is undefined while it isn't known,
   * `total` when there is none. Default "Cart, €147.00, 3 items", "Cart, empty" or "Cart".
   */
  name: (count: number | undefined, total: string | undefined) => string;
}

const defaultLabels: CartButtonLabels = {
  cart: "Cart",
  name: (count, total) => {
    if (count === undefined) return "Cart";
    if (count === 0) return "Cart, empty";
    // The sum right after the word, as they stand on the button: a voice command says what is seen.
    return `Cart, ${total ? `${total}, ` : ""}${count} ${count === 1 ? "item" : "items"}`;
  },
};

export interface CartButtonOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** How many items are in the cart. Leave it undefined until you know: 0 says that it is empty. */
  count?: number | undefined;
  /** The highest count that is written out: from the next one on it says `99+`. Default `99`. */
  max?: number | undefined;
  /** What it comes to, shown beside the icon. In a narrow `@container` only the name says it. */
  total?: MoneyAmount | null | undefined;
  /** The icon. Default `"bag"`. */
  icon?: "bag" | "basket" | "trolley" | Exclude<ReactNode, string> | undefined;
  /** Default `"ghost"`, and `"default"`, the filled one, when it floats. */
  variant?: "ghost" | "outline" | "default" | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`, and `"lg"` when it floats. */
  size?: "sm" | "md" | "lg" | undefined;
  /** An icon alone, or with the word beside it. Default `"icon"`. */
  shape?: "icon" | "label" | undefined;
  /** Whether it shows how many there are, or only that there are some. Default `"count"`. */
  indicator?: "count" | "dot" | undefined;
  /** Shows a spinner for the icon while the cart changes. It can still be pressed. Default `false`. */
  busy?: boolean | undefined;
  /** Fixes it to the lower end corner of the window, above the bars there. Default `false`. */
  floating?: boolean | undefined;
  /** Draws nothing while there is nothing in the cart. Default `false`. */
  hideEmpty?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CartButtonLabels> | undefined;
}

export type CartButtonProps = CartButtonOwnProps &
  Omit<ButtonProps, keyof CartButtonOwnProps | "children" | "loading">;

const icons: Record<"bag" | "basket" | "trolley", LucideIcon> = {
  bag: ShoppingBagIcon,
  basket: ShoppingBasketIcon,
  trolley: ShoppingCartIcon,
};
const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/** Round again where there is no room for the total. */
const narrowClasses = {
  sm: "@max-xs:w-8 @max-xs:px-0",
  md: "@max-xs:w-10 @max-xs:px-0",
  lg: "@max-xs:w-11 @max-xs:px-0",
};

/** The badge grows over the icon, not outwards, so that no count makes the button any wider. */
const countClasses = {
  sm: "-end-1.5 -top-2 h-3.5 min-w-3.5 px-0.5 text-[0.625rem]",
  md: "-end-2 -top-2.5 h-[1.125rem] min-w-[1.125rem] px-1 text-[0.6875rem]",
  lg: "-end-2 -top-2.5 h-[1.125rem] min-w-[1.125rem] px-1 text-[0.6875rem]",
};

/** On a filled button it has the page's colours, or it would be lost on the fill. */
const badgeColors = {
  page: "bg-primary text-primary-foreground ring-background",
  filled: "bg-background text-foreground ring-primary",
};

/** Whether `render` is a link: a plain one, or a router's, which has its address in `href` or `to`. */
function isLink(render: CartButtonProps["render"]): render is ReactElement {
  if (!isValidElement<Record<string, unknown>>(render)) return false;
  return render.type === "a" || "href" in render.props || "to" in render.props;
}

/** A link that looks like the button. It stays a link: a Button would give it the role of a button. */
const CartLink = forwardRef<HTMLElement, PartProps<"a">>(function CartLink(props, ref) {
  return usePart("a", "cart-button", "", props, ref);
});

/**
 * The button that opens the cart, with what is in it. `<DrawerTrigger render={<CartButton />} />` makes
 * it open a drawer, `render={<a href="/cart" />}` a link to a page.
 */
export const CartButton = forwardRef<HTMLElement, CartButtonProps>(function CartButton(
  {
    count: givenCount,
    max = 99,
    total,
    currency,
    locale: ownLocale,
    icon = "bag",
    floating = false,
    variant = floating ? "default" : "ghost",
    size = floating ? "lg" : "md",
    shape = "icon",
    indicator = "count",
    busy = false,
    hideEmpty = false,
    labels,
    render,
    className,
    ...props
  },
  ref,
) {
  // A sum that isn't there yet is NaN, and half a kilogram is one thing in the cart.
  const count =
    givenCount === undefined || Number.isNaN(givenCount)
      ? undefined
      : Math.max(0, Math.ceil(givenCount));
  const { format } = useMoney({ currency, locale: ownLocale }, "CartButton");
  const locale = useFormatLocale(ownLocale);
  const words = { ...defaultLabels, ...labels };
  const amount = (count && total != null && format(total)) || undefined;
  const works = useSteadyPending(busy);
  const reducedMotion = useReducedMotion();

  const badge = useRef<HTMLSpanElement>(null);
  const before = useRef(count);
  useEffect(() => {
    const was = before.current;
    before.current = count;
    // Not when the page has only just learnt what is in the cart, and not for one less.
    if (was === undefined || count === undefined || count <= was || reducedMotion) return;
    const glow = "0 0 6px color-mix(in oklab, var(--primary) 60%, transparent)";
    badge.current?.animate?.(
      [
        { scale: 1, filter: "none" },
        { scale: 1.3, filter: `drop-shadow(${glow})`, offset: 0.4 },
        { scale: 1, filter: "none" },
      ],
      { duration: 200, easing: "ease-out" },
    );
  }, [count, reducedMotion]);

  if (hideEmpty && !count) return null;

  const isWide = shape === "label" || amount !== undefined;
  const Icon = typeof icon === "string" ? icons[icon as keyof typeof icons] : undefined;
  const dot = indicator === "dot";
  const written = new Intl.NumberFormat(locale).format(Math.min(count ?? 0, max));
  const content = (
    <>
      <span
        aria-hidden="true"
        data-slot="cart-button-icon"
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center",
          size === "sm"
            ? "[&_svg:not([class*='size-'])]:size-4"
            : "[&_svg:not([class*='size-'])]:size-5",
        )}
      >
        {works ? (
          <LoaderCircleIcon
            data-slot="cart-button-spinner"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : Icon ? (
          <Icon />
        ) : (
          icon
        )}
        {!!count && (
          <span
            ref={badge}
            data-slot="cart-button-badge"
            // Drawn by CSS: as text it would be words on the button that its name leaves out, which
            // people who press buttons by saying their name trip over.
            data-count={dot ? undefined : count > max ? `${written}+` : written}
            className={cn(
              "absolute box-border flex items-center justify-center rounded-full font-semibold leading-none ring-2 [print-color-adjust:exact]",
              badgeColors[variant === "default" ? "filled" : "page"],
              dot
                ? "-end-0.5 -top-0.5 size-2 forced-colors:border-4"
                : [
                    "tabular-nums before:content-[attr(data-count)] before:[direction:ltr] forced-colors:border forced-colors:bg-[Canvas]",
                    countClasses[size],
                  ],
            )}
          />
        )}
      </span>
      {shape === "label" && <span data-slot="cart-button-label">{words.cart}</span>}
      {amount && (
        <span data-slot="cart-button-total" className="tabular-nums @max-xs:hidden">
          {amount}
        </span>
      )}
    </>
  );

  const buttonSize = isWide ? size : iconSizes[size];
  const classes = cn(
    // The badge stands out by 8px, and the words keep clear of it.
    isWide && ["gap-3", size === "sm" ? "px-3" : "px-4"],
    isWide && shape === "icon" && narrowClasses[size],
    floating && [
      "fixed end-4 bottom-[max(var(--glowyx-inset-bottom,0px),env(safe-area-inset-bottom,0px))] z-40 mb-4",
      "shadow-[var(--popup-shadow,0_12px_32px_rgb(0_0_0/0.2))]",
    ],
  );
  const own = {
    "data-slot": "cart-button",
    "data-variant": variant,
    "data-size": size,
    "aria-label": words.name(count, amount),
    "aria-busy": busy || undefined,
  };

  if (isLink(render)) {
    const merged = mergeClassName(
      [buttonVariants({ variant, size: buttonSize }), classes],
      className,
    );
    return (
      <CartLink
        ref={ref}
        {...own}
        {...(props as PartProps<"a">)}
        render={render}
        className={typeof merged === "function" ? merged({ disabled: false }) : merged}
      >
        {content}
      </CartLink>
    );
  }
  return (
    <Button
      ref={ref}
      variant={variant}
      size={buttonSize}
      render={render}
      className={mergeClassName(classes, className)}
      {...own}
      {...props}
    >
      {content}
    </Button>
  );
});
