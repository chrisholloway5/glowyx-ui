"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Button, type ButtonProps } from "./button.js";
import { Image, type ImageProps } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { InlineMessage, type InlineMessageProps } from "./inline-message.js";
import { Price, type PriceProps } from "./price.js";
import { QuantityStepper, type QuantityStepperProps } from "./quantity-stepper.js";

export type CartLineStatus = "default" | "pending" | "removed" | "unavailable";

export interface CartLineLabels {
  /** On the button that takes it out. Default "Remove". */
  remove: string;
  /** The name of that button. Begin it with the word on it. Default "Remove Linen shirt". */
  removeName: (name: string) => string;
  /** What is left of a removed line, seen and read. Default "Linen shirt removed". */
  removed: (name: string) => string;
  /** Default "Undo". */
  undo: string;
  /** The name of that button. Default "Undo removing Linen shirt". */
  undoName: (name: string) => string;
  /** What a screen reader reads after Undo. Default "Linen shirt is back in the cart". */
  restored: (name: string) => string;
  /** The quantity where it can't be changed. Default "Qty 2". */
  quantity: (quantity: string) => string;
  /** The price of one. Default "€49.00 each". */
  each: (price: string) => string;
  /** Below the price of what can't be bought any more. Default "Not counted". */
  notCounted: string;
  /** What a screen reader reads before a note that warns, as it can't see the icon. Default "Warning:". */
  warning: string;
  /** The same before an error. Default "Error:". */
  error: string;
}

const defaultLabels: CartLineLabels = {
  remove: "Remove",
  removeName: (name) => `Remove ${name}`,
  removed: (name) => `${name} removed`,
  undo: "Undo",
  undoName: (name) => `Undo removing ${name}`,
  restored: (name) => `${name} is back in the cart`,
  quantity: (quantity) => `Qty ${quantity}`,
  each: (price) => `${price} each`,
  notCounted: "Not counted",
  warning: "Warning:",
  error: "Error:",
};

interface CartLineContextValue {
  name: string;
  quantity: number | undefined;
  density: "comfortable" | "compact";
  status: CartLineStatus;
  readOnly: boolean;
  words: CartLineLabels;
  /** The ids of the notes, which describe the quantity. */
  notes: readonly string[];
  addNote: (id: string) => () => void;
}

const CartLineContext = createContext<CartLineContextValue>({
  name: "",
  quantity: undefined,
  density: "comfortable",
  status: "default",
  readOnly: false,
  words: defaultLabels,
  notes: [],
  addNote: () => () => {},
});

export interface CartLineOwnProps {
  /** What it is, such as "Linen shirt". Every control in the line is named after it. */
  name: string;
  /** How many of it there are. The parts take it from here, so it is written once. */
  quantity?: number | undefined;
  /** Pictures of 88 or 56px, and the room around them. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /**
   * `"pending"` while a change is being saved: only the price steps back, nothing is locked.
   * `"removed"` leaves one line with Undo in its place, `"unavailable"` is what can't be bought any
   * more. Default `"default"`.
   */
  status?: CartLineStatus | undefined;
  /** Runs for a press on Undo. Without it a removed line has no such button. */
  onRestore?: (() => void) | undefined;
  /** Nothing can be changed, as in an order that is placed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CartLineLabels> | undefined;
}

export type CartLineProps = CartLineOwnProps & PartProps<"li">;

/** What takes the focus when the line, or its Undo, has come back. */
const firstControl = [
  "[data-slot=cart-line-undo]",
  "[data-slot=cart-line-remove]",
  "[data-slot=quantity-stepper-remove]",
  "[data-slot=cart-line-gone]",
  "button",
];

/**
 * One thing in a cart or an order. It is a list item: put it in a `ul`, or pass `render={<div />}`. It
 * changes nothing by itself, `quantity`, `status` and the prices are yours.
 */
export const CartLine = forwardRef<HTMLElement, CartLineProps>(function CartLine(
  {
    name,
    quantity,
    density = "comfortable",
    status = "default",
    onRestore,
    readOnly = false,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const { announce, region } = useAnnounce({ delay: 300 });
  const [notes, setNotes] = useState<readonly string[]>([]);
  const addNote = useCallback((id: string) => {
    setNotes((ids) => [...ids, id]);
    return () => setNotes((ids) => ids.filter((each) => each !== id));
  }, []);

  const isRemoved = status === "removed";
  useFocusHandover(root, isRemoved, () => {
    for (const selector of firstControl) {
      const control = root.current?.querySelector<HTMLElement>(selector);
      if (control) return control;
    }
    return null;
  });

  // From one height to the other, so that the lines below slide and don't jump.
  const reducedMotion = useReducedMotion();
  const heightBefore = useRef<number | undefined>(undefined);
  const wasRemoved = useRef(isRemoved);
  const change = useStableCallback(() => {
    announce(isRemoved ? words.removed(name) : words.restored(name));
    const from = heightBefore.current;
    const to = root.current?.offsetHeight;
    if (reducedMotion || !from || !to) return;
    root.current?.animate?.(
      [
        { height: `${from}px`, overflow: "clip" },
        { height: `${to}px`, overflow: "clip" },
      ],
      { duration: 200, easing: "ease-out" },
    );
  });
  useIsomorphicLayoutEffect(() => {
    if (wasRemoved.current === isRemoved) return;
    wasRemoved.current = isRemoved;
    change();
  }, [isRemoved, change]);

  const latest = { name, quantity, density, status, readOnly, words, notes, addNote };
  // biome-ignore lint/correctness/useExhaustiveDependencies: labels stands for the words made of it.
  const context = useMemo(
    () => latest,
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [name, quantity, density, status, readOnly, labels, notes, addNote],
  );

  const compact = density === "compact";
  return usePart(
    "li",
    "cart-line",
    cn(
      "relative @container block w-full min-w-0 list-none border-border not-first:border-t text-sm",
      compact
        ? "py-(--glowyx-cart-line-pad,--spacing(3))"
        : "py-(--glowyx-cart-line-pad,--spacing(4))",
    ),
    {
      ...props,
      onClickCapture: (event) => {
        props.onClickCapture?.(event);
        // Before anybody hears of the press, since the line has another height afterwards.
        heightBefore.current = root.current?.offsetHeight;
      },
      children: (
        <CartLineContext.Provider value={context}>
          {isRemoved ? (
            <div
              data-slot="cart-line-gone"
              // Takes the focus of the button that was pressed when there is no other to take it.
              tabIndex={onRestore ? undefined : -1}
              className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md bg-muted py-1 ps-3 pe-1 text-muted-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring forced-colors:border"
            >
              <span data-slot="cart-line-removed" className="min-w-0 wrap-anywhere">
                {words.removed(name)}
              </span>
              {onRestore && (
                <Button
                  data-slot="cart-line-undo"
                  variant="ghost"
                  size="sm"
                  aria-label={words.undoName(name)}
                  className="text-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:bg-background"
                  onClick={onRestore}
                >
                  {words.undo}
                </Button>
              )}
            </div>
          ) : (
            <div
              data-slot="cart-line-body"
              className={cn(
                // Picture, quantity, room, price. The picture spans twelve rows, and only the last of
                // them grows, so it stretches none that holds something. Where it is narrow the
                // quantity and what follows stand below it, in the full width. Without a picture an
                // empty box keeps its rows, or a list of a set would come before the quantity.
                "grid min-w-0 grid-flow-row-dense grid-cols-[var(--glowyx-cart-line-start)_auto_minmax(0,1fr)_auto] grid-rows-[repeat(11,auto)_1fr] items-start [--glowyx-cart-line-start:0px]",
                "before:col-start-1 before:row-span-12 before:row-start-1 before:content-['']",
                "has-[>[data-slot=cart-line-image]]:[--glowyx-cart-line-start:calc(var(--cart-line-picture)+0.75rem)]",
                compact
                  ? "[--cart-line-picture:var(--glowyx-cart-line-picture-size,56px)]"
                  : "[--cart-line-picture:var(--glowyx-cart-line-picture-size,72px)] @sm:has-[>[data-slot=cart-line-image]]:[--glowyx-cart-line-start:calc(var(--cart-line-picture)+1rem)] @sm:[--cart-line-picture:var(--glowyx-cart-line-picture-size,88px)]",
                // What isn't a part of ours, such as the list of a set, has a row of its own.
                "[&>:not([data-slot^=cart-line-])]:col-span-full",
                compact
                  ? "[&>:not([data-slot^=cart-line-])]:col-start-2"
                  : "@sm:[&>:not([data-slot^=cart-line-])]:col-start-2",
              )}
            >
              {children}
            </div>
          )}
          {region}
        </CartLineContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-density": density,
      "data-status": status,
      "data-readonly": readOnly ? "" : undefined,
    },
  );
});

export interface CartLineImageOwnProps {
  /** Default `""`: the name stands beside it. */
  alt?: string | undefined;
  /** Shows a number at its corner, where no other part says how many there are. */
  count?: number | undefined;
  /** A picture of your own, such as an `<svg>`, in place of an address. */
  children?: ReactNode | undefined;
}

export type CartLineImageProps = CartLineImageOwnProps &
  Omit<ImageProps, "alt" | "ratio" | "children">;

/** The picture. It has its room from the start, and a drawing takes its place when there is none. */
export const CartLineImage = forwardRef<HTMLImageElement, CartLineImageProps>(
  function CartLineImage({ alt = "", count, className, children, ...props }, ref) {
    const { status, words } = useContext(CartLineContext);
    const isOff = status === "unavailable";
    const locale = useMoney().locale;
    const number = count === undefined ? "" : new Intl.NumberFormat(locale).format(count);
    return (
      <span
        data-slot="cart-line-image"
        className="relative col-start-1 row-span-12 row-start-1 block w-(--cart-line-picture)"
      >
        {children != null ? (
          <span
            data-slot="cart-line-picture"
            className={cn(
              "block aspect-square overflow-hidden rounded-md border border-border [&>*]:size-full [&>*]:object-cover",
              isOff && "opacity-50 grayscale",
              className,
            )}
          >
            {children}
          </span>
        ) : (
          <Image
            ref={ref}
            alt={alt}
            ratio="square"
            frame="line"
            fallback={
              <ImagePlaceholder render={<span />} kind="product" size="sm" className="size-full" />
            }
            className={cn("rounded-md", isOff && "opacity-50 grayscale", className)}
            {...props}
          />
        )}
        {number && (
          <span
            data-slot="cart-line-count"
            className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 font-semibold text-background text-xs leading-none tabular-nums ring-2 ring-(--glowyx-cart-line-surface,var(--background)) [print-color-adjust:exact] forced-colors:border forced-colors:bg-[Canvas]"
          >
            <span aria-hidden="true" suppressHydrationWarning>
              {number}
            </span>
            <span data-slot="cart-line-count-text" className="sr-only" suppressHydrationWarning>
              {words.quantity(number)}
            </span>
          </span>
        )}
      </span>
    );
  },
);

/** Beside the picture, up to the price where that stands at the end of the same row. */
const textPlace = {
  comfortable: "col-start-2 col-end-[-1] min-w-0 @sm:col-end-[-2]",
  compact: "col-start-2 col-end-[-2] min-w-0",
};

/**
 * After the quantity, or in a row of its own where that is too narrow. A text button's own padding would
 * set its words in from the text above, so where nothing stands before it, it is moved out by that much.
 */
const buttonPlace = {
  comfortable:
    "-ms-2.5 col-span-full @sm:col-span-1 @sm:col-start-3 @sm:[[data-slot=cart-line-quantity]~&]:ms-1",
  compact: "-ms-2.5 col-start-3 [[data-slot=cart-line-quantity]~&]:ms-1",
};

/** Whether a button stands in CartLineActions, which has a place already. */
const ActionsContext = createContext(false);

export type CartLineTitleProps = PartProps<"div">;

/** What it is. Without children it writes the line's `name`. `render={<a href="…" />}` links it. */
export const CartLineTitle = forwardRef<HTMLElement, CartLineTitleProps>(function CartLineTitle(
  { children, ...props },
  ref,
) {
  const { name, status, density } = useContext(CartLineContext);
  return usePart(
    "div",
    "cart-line-title",
    cn(
      textPlace[density],
      "rounded-sm font-medium leading-5 wrap-anywhere",
      status === "unavailable" ? "text-muted-foreground" : "text-foreground",
      "[&:any-link]:underline-offset-4 [&:any-link]:hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    ),
    { ...props, children: children ?? name },
    ref,
  );
});

export type CartLineOptionsProps = PartProps<"div">;

/** What was chosen: CartLineOption one after the other. */
export const CartLineOptions = forwardRef<HTMLElement, CartLineOptionsProps>(
  function CartLineOptions({ children, ...props }, ref) {
    const { density } = useContext(CartLineContext);
    return usePart(
      "div",
      "cart-line-options",
      cn(textPlace[density], "mt-0.5 text-[0.8125rem] text-muted-foreground leading-5"),
      {
        ...props,
        children: (
          <dl data-slot="cart-line-options-list" className="m-0 flex flex-wrap gap-x-3">
            {children}
          </dl>
        ),
      },
      ref,
    );
  },
);

export interface CartLineOptionOwnProps {
  /** What was chosen from, such as "Size". */
  label: ReactNode;
  /** The choice, such as "M". */
  value: ReactNode;
}

export type CartLineOptionProps = CartLineOptionOwnProps & Omit<PartProps<"div">, "children">;

/** One choice, such as the size. Goes in CartLineOptions. */
export const CartLineOption = forwardRef<HTMLElement, CartLineOptionProps>(function CartLineOption(
  { label, value, ...props },
  ref,
) {
  const { status } = useContext(CartLineContext);
  return usePart(
    "div",
    "cart-line-option",
    "min-w-0 wrap-anywhere",
    {
      ...props,
      children: (
        <>
          <dt data-slot="cart-line-option-label" className="inline">
            {label}
          </dt>{" "}
          <dd
            data-slot="cart-line-option-value"
            // Else a page from right to left draws "12 cm" as "cm 12".
            dir="auto"
            className={cn("m-0 inline", status !== "unavailable" && "text-foreground")}
          >
            {value}
          </dd>
        </>
      ),
    },
    ref,
  );
});

export interface CartLineNoteOwnProps {
  /** Default `"info"`. */
  tone?: "info" | "warning" | "error" | undefined;
}

export type CartLineNoteProps = CartLineNoteOwnProps & Omit<InlineMessageProps, "tone">;

/** What has to be known about this line, such as a new price. It describes the quantity too. */
export const CartLineNote = forwardRef<HTMLSpanElement, CartLineNoteProps>(function CartLineNote(
  { tone = "info", id: givenId, className, ...props },
  ref,
) {
  const { addNote, density, words } = useContext(CartLineContext);
  const ownId = useId();
  const id = givenId ?? ownId;
  useEffect(() => addNote(id), [addNote, id]);
  return (
    <InlineMessage
      ref={ref}
      id={id}
      tone={tone}
      toneLabel={tone === "info" ? undefined : words[tone]}
      data-slot="cart-line-note"
      className={cn(textPlace[density], "mt-1 text-foreground", className)}
      {...props}
    />
  );
});

function writeQuantity(
  quantity: number,
  unit: QuantityStepperProps["unit"],
  locale: Intl.LocalesArgument,
): string {
  if (typeof unit === "string") {
    try {
      return new Intl.NumberFormat(locale, { style: "unit", unit }).format(quantity);
    } catch {
      // A word that Intl doesn't know as a unit.
    }
  }
  const number = new Intl.NumberFormat(locale).format(quantity);
  const word = typeof unit === "function" ? unit(quantity) : unit;
  return word ? `${number}\u00a0${word}` : number;
}

export type CartLineQuantityProps = Omit<QuantityStepperProps, "itemName">;

/**
 * A Quantity Stepper with the line's `quantity`, named after it. Where nothing can be changed it is a
 * text: "Qty 2".
 */
export const CartLineQuantity = forwardRef<HTMLDivElement, CartLineQuantityProps>(
  function CartLineQuantity(
    { value, className, readOnly: ownReadOnly, "aria-describedby": describedBy, ...props },
    ref,
  ) {
    const line = useContext(CartLineContext);
    const money = useMoney();
    const locale = useFormatLocale(props.locale ?? money.locale);
    const quantity = value ?? line.quantity;
    const classes = cn(
      "mt-2 self-center",
      line.density === "compact"
        ? "col-start-2"
        : "col-span-2 col-start-1 row-start-13 @sm:col-span-1 @sm:col-start-2 @sm:row-start-auto",
      className,
    );

    if (line.readOnly || ownReadOnly || line.status === "unavailable") {
      const shown = quantity ?? props.defaultValue ?? 1;
      return (
        <div
          ref={ref}
          data-slot="cart-line-quantity"
          className={cn(classes, "text-[0.8125rem] text-muted-foreground leading-5 tabular-nums")}
          suppressHydrationWarning
        >
          {line.words.quantity(writeQuantity(shown, props.unit, locale))}
        </div>
      );
    }
    return (
      <QuantityStepper
        ref={ref}
        size={line.density === "compact" ? "sm" : "md"}
        locale={money.locale}
        value={quantity}
        itemName={line.name}
        aria-describedby={[...line.notes, describedBy].filter(Boolean).join(" ") || undefined}
        // A high price beside it would push its buttons over the number.
        className={cn("min-w-max", classes)}
        {...props}
        data-slot="cart-line-quantity"
      />
    );
  },
);

export interface CartLinePriceOwnProps {
  /** What the whole line costs. It is never worked out here, as discounts would make it wrong. */
  value: MoneyAmount | null | undefined;
  /**
   * What one costs, below the price. Shown only for more than one: by the line's `quantity`, or, without
   * it, when the two prices differ.
   */
  each?: MoneyAmount | null | undefined;
}

export type CartLinePriceProps = CartLinePriceOwnProps &
  Omit<PriceProps, "value" | "to" | "from" | "period">;

/** The price of the line, at its end. `className` goes to the element around both prices. */
export const CartLinePrice = forwardRef<HTMLDivElement, CartLinePriceProps>(function CartLinePrice(
  { value, each, className, currency, locale, trimZeros, tone, ...props },
  ref,
) {
  const { quantity, density, status, words } = useContext(CartLineContext);
  const { format } = useMoney({ currency, locale, trimZeros }, "CartLinePrice");
  const price = value == null ? "" : format(value);
  const single = each == null ? "" : format(each);
  const showsEach = single && (quantity === undefined ? single !== price : quantity > 1);
  const isPending = status === "pending";
  const isGone = status === "unavailable";
  return (
    <div
      ref={ref}
      data-slot="cart-line-price"
      aria-busy={isPending || undefined}
      className={cn(
        // No min-w-0: an amount never breaks, so its column must not be narrower and draw it over the title.
        "flex flex-col items-end text-end",
        // At the end of the first row, or beside the quantity where that is too narrow. Over several
        // rows, so that a second line in it pushes nothing down.
        density === "compact"
          ? "col-start-4 row-span-3 row-start-1 ps-4"
          : // Beside the quantity, and below it where large text leaves no room for both.
            "col-span-2 col-start-3 row-start-13 mt-2 self-center ps-3 @max-[13rem]:col-span-full @max-[13rem]:col-start-1 @max-[13rem]:row-start-14 @max-[13rem]:ps-0 @sm:col-span-1 @sm:col-start-4 @sm:row-span-3 @sm:row-start-1 @sm:mt-0 @sm:self-start @sm:ps-4",
        className,
      )}
    >
      <Price
        size="sm"
        value={value}
        currency={currency}
        locale={locale}
        trimZeros={trimZeros}
        tone={isPending || isGone ? "muted" : tone}
        className={cn(
          "leading-5 transition-colors duration-150 motion-reduce:transition-none",
          isPending && "font-normal",
        )}
        {...props}
      />
      {showsEach && !isGone && (
        <span
          data-slot="cart-line-each"
          dir="auto"
          className="text-muted-foreground text-xs leading-4 tabular-nums"
          suppressHydrationWarning
        >
          {words.each(single)}
        </span>
      )}
      {isGone && (
        <span data-slot="cart-line-not-counted" className="text-muted-foreground text-xs leading-4">
          {words.notCounted}
        </span>
      )}
    </div>
  );
});

export type CartLineActionsProps = PartProps<"div">;

/** A row for CartLineRemove and buttons such as "Save for later". It is left out of a read-only line. */
export const CartLineActions = forwardRef<HTMLElement, CartLineActionsProps>(
  function CartLineActions(props, ref) {
    const { readOnly, density } = useContext(CartLineContext);
    const element = usePart(
      "div",
      "cart-line-actions",
      cn("mt-2 flex min-w-0 flex-wrap self-center", buttonPlace[density]),
      props,
      ref,
    );
    return readOnly ? null : (
      <ActionsContext.Provider value={true}>{element}</ActionsContext.Provider>
    );
  },
);

export interface CartLineRemoveOwnProps {
  /** Takes it out. Set the line's `status` to `"removed"`, and it offers to undo it. */
  onRemove?: (() => void) | undefined;
}

export type CartLineRemoveProps = CartLineRemoveOwnProps & ButtonProps;

/** The button that takes the line out. It is left out of a read-only line. */
export const CartLineRemove = forwardRef<HTMLElement, CartLineRemoveProps>(function CartLineRemove(
  { onRemove, onClick, className, children, ...props },
  ref,
) {
  const { name, readOnly, density, words } = useContext(CartLineContext);
  const inActions = useContext(ActionsContext);
  if (readOnly) return null;
  return (
    <Button
      ref={ref}
      data-slot="cart-line-remove"
      variant="ghost"
      size="sm"
      aria-label={words.removeName(name)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onRemove?.();
      }}
      className={(state) =>
        cn(
          "justify-self-start px-2.5 text-muted-foreground [[data-slot=cart-line-body]>&]:mt-2 [[data-slot=cart-line-body]>&]:self-center [:where(&:not(:disabled,[data-disabled]))]:hover:text-foreground",
          !inActions && buttonPlace[density],
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      {children ?? words.remove}
    </Button>
  );
});
