"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { MoneyAmount } from "../../lib/money.js";
import { linkTo } from "../../lib/script-address.js";
import {
  type ChosenOptions,
  findVariant,
  type ProductOption,
  type ProductVariant,
} from "../../lib/variant-options.js";
import {
  AddToCartButton,
  type AddToCartButtonProps,
  type AddToCartStatus,
} from "./add-to-cart-button.js";
import { Button } from "./button.js";
import { DeliveryEstimate, type DeliveryEstimateProps } from "./delivery-estimate.js";
import { EmailField } from "./email-field.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { InlineMessage } from "./inline-message.js";
import { Price, type PriceProps } from "./price.js";
import { QuantityStepper, type QuantityStepperProps } from "./quantity-stepper.js";
import { RatingDisplay, type RatingDisplayProps } from "./rating.js";
import { StockStatus, type StockStatusProps } from "./stock-status.js";
import {
  VariantPicker,
  type VariantPickerChangeDetails,
  type VariantPickerProps,
} from "./variant-picker.js";

/** One thing in the stock, such as the green coat in M. Give yours more fields, they come back typed. */
export interface BuyBoxVariant extends ProductVariant {
  /** What it cost before. */
  was?: MoneyAmount | null | undefined;
  /** How many there are. At 0 it is sold out. Without a number nothing is said of it. */
  stock?: number | undefined;
  /** It can be bought before it is there. The button and the stock say which of the two it is. */
  ahead?: "pre-order" | "back-order" | undefined;
}

/** What is sold. Hand in the same object at each render, and a new one when something in it changes. */
export interface BuyBoxProduct<Variant extends BuyBoxVariant = BuyBoxVariant> {
  name: string;
  /** What people choose. Empty when there is one kind. */
  options: readonly ProductOption[];
  /** At least one. */
  variants: readonly Variant[];
  /** The average of its stars. */
  rating?: number | null | undefined;
  /** How many reviews that comes from. */
  reviews?: number | undefined;
}

export interface BuyBoxLabels {
  /** Beside an option that is still open. Default `(option) => "Choose a size"`. */
  choose: (option: string) => string;
  /** When a request fails without words of its own. Default `"That didn't work. Please try again."` */
  failed: string;
  /** Above the number. Default `"Quantity"`. */
  quantity: string;
  /** When there are fewer than were wanted. Default `"Only 2 left, so the quantity is now 2."` */
  fewer: (count: number) => string;
  /** The button for what is sold out, with `onNotify`. Default `"Tell me when it is back"`. */
  notify: string;
  /** Default `"Your email"`. */
  email: string;
  /** Default `"One message when it is back, and nothing else."` */
  emailHint: string;
  /** Default `"We will write to ida@example.com when Rain coat, Moss, M is back."` */
  noted: (email: string, item: string) => string;
}

const defaultLabels: BuyBoxLabels = {
  choose: (option) => `Choose ${/^[aeiou]/i.test(option) ? "an" : "a"} ${option.toLowerCase()}`,
  failed: "That didn't work. Please try again.",
  quantity: "Quantity",
  fewer: (count) => `Only ${count} left, so the quantity is now ${count}.`,
  notify: "Tell me when it is back",
  email: "Your email",
  emailHint: "One message when it is back, and nothing else.",
  noted: (email, item) => `We will write to ${email} when ${item} is back.`,
};

/** What a request may answer: nothing when it went well, or why it didn't, in words for people. */
// biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing is the usual one
export type BuyBoxAnswer = void | undefined | { error?: string | undefined };

export interface BuyBoxOrder<Variant extends BuyBoxVariant = BuyBoxVariant> {
  variant: Variant;
  quantity: number;
}

export interface BuyBoxNotice<Variant extends BuyBoxVariant = BuyBoxVariant> {
  variant: Variant;
  email: string;
}

export interface UseBuyBoxReturn<Variant extends BuyBoxVariant = BuyBoxVariant> {
  product: BuyBoxProduct<Variant>;
  /** The chosen value of each option, by the option's name. */
  value: Record<string, string>;
  /** What that is in the stock, or `undefined` while an option is open. */
  variant: Variant | undefined;
  /** What is chosen in words, such as `["Moss", "M"]`. */
  names: readonly string[];
  quantity: number;
  /** The most that can be bought now. */
  max: number | undefined;
  /** Whether it can be bought: `"choose"` while an option is open. */
  availability: NonNullable<AddToCartButtonProps["availability"]>;
  /** Where the adding stands, whichever button began it. */
  status: AddToCartStatus;
  /**
   * What the button does: adds it, or leads to the option that is still open, or to the notice for what
   * is sold out. It resolves with whether it was added.
   */
  add: () => Promise<boolean>;
}

/** An answer that says why not. Its words are for people, those of other errors aren't. */
class Refusal extends Error {}

interface Run {
  /** The button that began it. Two of them share one state, and only one says how it went. */
  by: string;
  /** What it is about. By the time it ends, another one may be chosen. */
  item: string;
  ended?: "added" | "error" | undefined;
  reason?: string | undefined;
}

interface BoxValue extends Omit<UseBuyBoxReturn, "add"> {
  /** All of them, and those that are sold out say so in the way of the Variant Picker. */
  variants: readonly BuyBoxVariant[];
  words: BuyBoxLabels;
  money: { currency?: string | undefined; locale?: Intl.LocalesArgument | undefined };
  /** The product's name with what is chosen. */
  item: string;
  run: Run | null;
  press: (by: string) => Promise<boolean>;
  choose: (value: Record<string, string>, details: VariantPickerChangeDetails) => void;
  setQuantity: (quantity: number) => void;
  /** What to do about the first option that is open: "Choose a size". */
  next: string | undefined;
  /** Whether a press found it open. */
  isAsked: boolean;
  /** Whether the quantity went down by itself. */
  isFewer: boolean;
  pickerRef: RefObject<HTMLDivElement | null>;
  notice: {
    isOpen: boolean;
    /** Whom each variant was noted for, by its id. */
    noted: Readonly<Record<string, string>>;
    send: ((email: string) => Promise<BuyBoxAnswer>) | undefined;
    /** The ref of the field, and of the words that come after it. */
    takePlace: (element: HTMLElement | null) => void;
  };
}

const BoxContext = createContext<BoxValue | null>(null);

function useBox(part: string): BoxValue {
  const box = useContext(BoxContext);
  if (box) return box;
  throw new Error(`Glowyx UI: ${part} belongs inside a BuyBox.`);
}

/**
 * What is chosen in the BuyBox around it, for a gallery that follows the colour or a bar of your own.
 * Name the type of your variants to get them back: `useBuyBox<MyVariant>()`.
 */
export function useBuyBox<
  Variant extends BuyBoxVariant = BuyBoxVariant,
>(): UseBuyBoxReturn<Variant> {
  const box = useBox("useBuyBox");
  const { product, value, variant, names, quantity, max, availability, status, press } = box;
  const add = () => press("");
  const all: UseBuyBoxReturn = {
    ...{ product, value, variant, names, quantity, max, availability, status, add },
  };
  return all as UseBuyBoxReturn<Variant>;
}

const isGone = ({ available, stock, ahead }: BuyBoxVariant) =>
  available === false || (!ahead && available === undefined && stock !== undefined && stock <= 0);

export interface BuyBoxOwnProps<Variant extends BuyBoxVariant = BuyBoxVariant> {
  /** What is sold: its name, its options and all its variants. */
  product: BuyBoxProduct<Variant>;
  /** The chosen value of each option by the option's name, when you keep it. */
  value?: ChosenOptions | undefined;
  /** What is chosen at the start. Default nothing: a size that nobody chose comes back as a parcel. */
  defaultValue?: ChosenOptions | undefined;
  /** Runs with all that is chosen. `details.variant` is what that is in the stock. */
  onValueChange?:
    | ((value: Record<string, string>, details: VariantPickerChangeDetails<Variant>) => void)
    | undefined;
  /** How many of it, when you keep that. */
  quantity?: number | undefined;
  /** How many at the start. Default `1`. */
  defaultQuantity?: number | undefined;
  /** Runs with a new quantity, also when it goes down because fewer are left. */
  onQuantityChange?: ((quantity: number) => void) | undefined;
  /** The most of it in one order. What is in stock counts by itself. */
  max?: number | undefined;
  /**
   * Puts it in the cart. Return the promise of your request: until it settles no button adds a second
   * time. Resolve with `{ error: "…" }` to say why it can't be.
   */
  onAdd?: ((order: BuyBoxOrder<Variant>) => BuyBoxAnswer | Promise<BuyBoxAnswer>) | undefined;
  /** Runs with what `onAdd` or `onNotify` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * Notes who wants to hear when something is back. Without it, what is sold out says so and offers
   * nothing.
   */
  onNotify?: ((notice: BuyBoxNotice<Variant>) => BuyBoxAnswer | Promise<BuyBoxAnswer>) | undefined;
  /** An ISO 4217 code such as `"EUR"`. Default: MoneyProvider's. */
  currency?: string | undefined;
  /** The language of the prices. Default: MoneyProvider's, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. Those of the button, the price and the stock are props of theirs. */
  labels?: Partial<BuyBoxLabels> | undefined;
}

export type BuyBoxProps<Variant extends BuyBoxVariant = BuyBoxVariant> = BuyBoxOwnProps<Variant> &
  Omit<PartProps<"section">, keyof BuyBoxOwnProps>;

/** Gives it the focus, and brings it into view where the browser doesn't: Safari leaves the page as it is. */
function goTo(element: HTMLElement | null | undefined) {
  if (!element) return;
  element.focus();
  const { top, bottom } = element.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) element.scrollIntoView?.({ block: "center" });
}

const nothing: ChosenOptions = {};

/** Where to choose what is open: the option with that title, else the first one that is open. */
function findOpen(picker: HTMLElement | null, title: string | undefined) {
  const open = [...(picker?.querySelectorAll("[data-slot=variant-option][data-open]") ?? [])];
  const titleOf = (each: Element) =>
    each.querySelector("[data-slot=variant-option-name]")?.textContent;
  return (open.find((each) => titleOf(each) === title) ?? open[0])?.querySelector<HTMLElement>(
    "[data-slot=variant-option-value],[data-slot=variant-option-select]",
  );
}

const Root = forwardRef<HTMLElement, BuyBoxProps>(function BuyBox(
  {
    product,
    value: givenValue,
    defaultValue = nothing,
    onValueChange,
    quantity: givenQuantity,
    defaultQuantity = 1,
    onQuantityChange,
    max: mostInOrder,
    onAdd,
    onError = console.error,
    onNotify,
    currency,
    locale,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { name, options, variants: given } = product;
  const variants = useMemo(
    () => given.map((each) => (isGone(each) ? { ...each, available: false } : each)),
    [given],
  );
  const [chosen, setChosen] = useControllableState({ value: givenValue, defaultValue });
  const [wanted, setQuantity] = useControllableState({
    value: givenQuantity,
    defaultValue: defaultQuantity,
    onValueChange: onQuantityChange,
    name: "quantity",
  });

  const value: Record<string, string> = {};
  let open: ProductOption | undefined;
  for (const option of options) {
    const { values } = option;
    // Where there is nothing to choose, nobody has to. And an old link may say a size that is gone.
    const picked =
      values.length === 1 ? values[0] : values.find((each) => each.value === chosen[option.name]);
    if (picked) value[option.name] = picked.value;
    else open ??= option;
  }
  const at = variants.indexOf(findVariant(variants, value) as (typeof variants)[number]);
  if (at < 0 && !open) {
    // Values that were never made together: the last of them has to be chosen again.
    open = options.filter(({ values }) => values.length > 1).pop();
    if (open) delete value[open.name];
  }
  const names = options.flatMap(({ name, values }) => {
    const picked = values.find((each) => each.value === value[name]);
    return picked ? [picked.label ?? picked.value] : [];
  });
  // The one that was handed in, and not our copy of it.
  const variant = given[at];
  const isSoldOut = at >= 0 && variants[at]?.available === false;
  const availability = !variant
    ? "choose"
    : isSoldOut
      ? "sold-out"
      : (variant.ahead ?? "available");
  const item = [name, ...names].join(", ");

  // At 0 and still for sale, the shop sells on without counting.
  const isCounted = variant && !variant.ahead && !isSoldOut && Number(variant.stock) > 0;
  const inStock = isCounted ? variant.stock : undefined;
  const max = inStock === undefined ? mostInOrder : Math.min(inStock, mostInOrder ?? inStock);
  const quantity = max === undefined ? wanted : Math.min(wanted, max);

  const { announce, region } = useAnnounce();
  const [fewer, setFewer] = useState<string>();
  const less = variant && quantity < wanted ? quantity : 0;
  const lower = useStableCallback(() => {
    setQuantity(less);
    // What one order may have is a rule, and says nothing about the stock.
    if (less !== inStock) return;
    setFewer(variant?.id);
    announce(words.fewer(less));
  });
  // Here and not where it is chosen: fewer can be left, too, because the page heard so from its server.
  useEffect(() => {
    if (less) lower();
  }, [less, lower]);

  const pickerRef = useRef<HTMLDivElement>(null);
  const [isAsked, setAsked] = useState(false);

  const [run, setRun] = useState<Run | null>(null);
  const adding = useAsyncAction(
    async (_, ...[order]: [order: BuyBoxOrder, run: Run]) => {
      const answer = await onAdd?.(order);
      if (answer?.error) throw new Refusal(answer.error);
    },
    {
      onSuccess: (_, __, run) => setRun({ ...run, ended: "added" }),
      onError: (error, _, run) => {
        const isRefusal = error instanceof Refusal;
        setRun({ ...run, ended: "error", reason: isRefusal ? error.message : words.failed });
        if (!isRefusal) onError(error);
      },
    },
  );
  const isAdded = run?.ended === "added";
  useEffect(() => {
    if (!isAdded) return;
    const timer = setTimeout(() => setRun(null), 2000);
    return () => clearTimeout(timer);
  }, [isAdded]);

  const [isOpen, setOpen] = useState(false);
  const [noted, setNoted] = useState<Readonly<Record<string, string>>>({});
  const place = useRef<HTMLElement | null>(null);
  /** Whether the focus goes there as soon as it is drawn. */
  const wantsFocus = useRef(false);
  const takePlace = useCallback((element: HTMLElement | null) => {
    place.current = element;
    if (!element || !wantsFocus.current) return;
    wantsFocus.current = false;
    goTo(element);
  }, []);

  const press = async (by: string) => {
    if (adding.pending) return false;
    if (!variant) {
      setAsked(true);
      goTo(findOpen(pickerRef.current, open?.label ?? open?.name));
      return false;
    }
    if (isSoldOut) {
      if (!onNotify) return false;
      if (place.current) goTo(place.current);
      else {
        wantsFocus.current = true;
        setOpen(true);
      }
      return false;
    }
    // Without a cart nothing is added, and nobody says so.
    if (!onAdd) return false;
    const next = { by, item };
    setRun(next);
    return (await adding.run({ variant, quantity }, next)).ok;
  };

  const box: BoxValue = {
    ...{ product, variants, value, variant, names, quantity, max, availability },
    ...{ words, item, run, press, isAsked, pickerRef },
    next: open && words.choose(open.label ?? open.name),
    status: adding.pending ? "pending" : (run?.ended ?? "idle"),
    money: { currency, locale },
    choose: (next, details) => {
      let isRefused = false;
      onValueChange?.(next, {
        ...details,
        // Again the one that was handed in.
        variant: given[variants.indexOf(details.variant as (typeof variants)[number])],
        cancel: () => {
          isRefused = true;
          details.cancel();
        },
      });
      if (isRefused) return;
      setChosen(next);
      setAsked(false);
      setFewer(undefined);
      // Or the field would take the button's place when this one sells out, too.
      if (details.variant?.available !== false) setOpen(false);
      // What went wrong with another one is over.
      if (!adding.pending) setRun(null);
    },
    setQuantity: (next) => {
      setQuantity(next);
      setFewer(undefined);
    },
    isFewer: fewer !== undefined && fewer === variant?.id,
    notice: {
      isOpen,
      noted,
      send:
        onNotify &&
        (async (email) => {
          if (!variant) return;
          try {
            const answer = await onNotify({ variant, email });
            if (answer?.error) return answer;
          } catch (error) {
            onError(error);
            return { error: words.failed };
          }
          const { activeElement, body } = document;
          const form = place.current?.closest("form");
          // Not from somebody who has gone on by now.
          if (form && (activeElement === body || form.contains(activeElement))) {
            wantsFocus.current = true;
          } else announce(words.noted(email, item));
          setNoted((last) => ({ ...last, [variant.id]: email }));
        }),
      takePlace,
    },
  };

  return usePart(
    "section",
    "buy-box",
    "relative flex min-w-0 flex-col gap-5 text-foreground",
    {
      ...props,
      children: (
        <BoxContext.Provider value={box}>
          {children}
          {region}
        </BoxContext.Provider>
      ),
    },
    ref,
    { "aria-label": name },
  );
});

// forwardRef loses the type of the variants, so that onAdd would give back less than it was given.
/**
 * One product to buy: its parts read one state, so that a page and the bar at its foot never add two
 * different things. It may stand round the gallery and the bar as well. Don't put it into a form.
 */
export const BuyBox = Root as <Variant extends BuyBoxVariant>(
  props: BuyBoxProps<Variant> & RefAttributes<HTMLElement>,
) => ReactElement;

export interface BuyBoxTitleOwnProps {
  /** Which heading it is. Default `1`, as on the product's own page. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type BuyBoxTitleProps = BuyBoxTitleOwnProps & PartProps<"h1">;

/** The product's name, or your children in its place. */
export const BuyBoxTitle = forwardRef<HTMLElement, BuyBoxTitleProps>(function BuyBoxTitle(
  { headingLevel = 1, children, ...props },
  ref,
) {
  const { product } = useBox("BuyBoxTitle");
  return usePart(
    `h${headingLevel}` as "h1",
    "buy-box-title",
    "m-0 min-w-0 text-balance font-semibold text-2xl/8 tracking-tight wrap-break-word",
    { ...props, children: children ?? product.name },
    ref,
  );
});

export interface BuyBoxRatingOwnProps {
  /** Where the reviews are, such as `"#reviews"`. */
  href?: string | undefined;
}

export type BuyBoxRatingProps = BuyBoxRatingOwnProps &
  Omit<RatingDisplayProps, "value"> &
  Partial<Pick<RatingDisplayProps, "value">>;

const focusRing =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** The product's stars, which can lead to its reviews. Nothing without a rating. */
export const BuyBoxRating = forwardRef<HTMLSpanElement, BuyBoxRatingProps>(function BuyBoxRating(
  { href, value, count, ...props },
  ref,
) {
  const { product, money } = useBox("BuyBoxRating");
  const stars = value ?? product.rating;
  if (stars == null) return null;
  const display = (
    <RatingDisplay
      ref={ref}
      locale={money.locale}
      value={stars}
      count={count ?? product.reviews}
      {...props}
    />
  );
  if (href === undefined) return display;
  return (
    <a
      {...linkTo(href)}
      data-slot="buy-box-rating"
      className={cn("inline-flex min-h-6 w-fit max-w-full items-center rounded-sm", focusRing)}
    >
      {display}
    </a>
  );
});

/** What it costs as far as it is chosen: one price, or the lowest of those that are still possible. */
function priceOf({
  product,
  value,
  variant,
}: BoxValue): Pick<PriceProps, "value" | "was" | "from"> {
  if (variant) return { value: variant.price ?? null, was: variant.was ?? null };
  const fitting = product.variants.filter(
    ({ options, price }) =>
      price !== undefined && Object.entries(value).every(([name, one]) => options[name] === one),
  );
  const there = fitting.filter((each) => !isGone(each));
  const [first, ...others] = there.length > 0 ? there : fitting;
  if (!first) return { value: null };
  let lowest = first;
  for (const each of others) if (Number(each.price) < Number(lowest.price)) lowest = each;
  const isOne = others.every(({ price }) => Number(price) === Number(first.price));
  // Reduced from the same price, or nobody can say yet by how much.
  const isSame = isOne && others.every(({ was }) => Number(was ?? 0) === Number(first.was ?? 0));
  return {
    value: lowest.price ?? null,
    from: !isOne,
    was: isSame ? (first.was ?? null) : null,
  };
}

export type BuyBoxPriceProps = Partial<PriceProps>;

/** The price of what is chosen. While something is open, the lowest one: "From €119.00". */
export const BuyBoxPrice = forwardRef<HTMLElement, BuyBoxPriceProps>(function BuyBoxPrice(
  { value, ...props },
  ref,
) {
  const box = useBox("BuyBoxPrice");
  const own = priceOf(box);
  return (
    <Price
      ref={ref}
      size="lg"
      {...box.money}
      {...(value === undefined ? own : undefined)}
      {...props}
      value={value === undefined ? own.value : value}
    />
  );
});

export type BuyBoxOptionsProps = Omit<
  VariantPickerProps<BuyBoxVariant>,
  "options" | "variants" | "value" | "defaultValue" | "onValueChange" | "required" | "name" | "form"
>;

/**
 * The Variant Picker of the product. Its children are VariantOptions, if you want them in another
 * order, with another look, or with a size guide as `action`. Nothing where there is nothing to choose.
 */
export const BuyBoxOptions = forwardRef<HTMLDivElement, BuyBoxOptionsProps>(function BuyBoxOptions(
  { stockText, ...props },
  forwardedRef,
) {
  const { product, variants, value, choose, next, isAsked, pickerRef, money } =
    useBox("BuyBoxOptions");
  const ref = useMergedRefs(pickerRef, forwardedRef);
  if (product.options.every(({ values }) => values.length < 2)) return null;
  return (
    <Field invalid={isAsked && next !== undefined} className="gap-2">
      <VariantPicker
        ref={ref}
        aria-label={product.name}
        {...money}
        stockText={stockText}
        {...props}
        options={product.options}
        variants={variants}
        value={value}
        onValueChange={choose}
      />
      <FieldError>{next}</FieldError>
    </Field>
  );
});

export type BuyBoxStockProps = Omit<StockStatusProps, "status" | "count">;

/** How many are left of what is chosen. Until then it keeps its place free, which `className` styles. */
export const BuyBoxStock = forwardRef<HTMLSpanElement, BuyBoxStockProps>(function BuyBoxStock(
  { className, ...props },
  ref,
) {
  const { variant } = useBox("BuyBoxStock");
  const { stock, ahead, available } = variant ?? {};
  // At 0 and still for sale, neither "in stock" nor "out of stock" is true.
  const known = ahead ?? (available && stock === undefined ? "in-stock" : undefined);
  return (
    <div data-slot="buy-box-stock" className={cn("flex min-h-5 min-w-0 items-center", className)}>
      {variant && (
        <StockStatus
          ref={ref}
          {...props}
          count={Number(stock) > 0 ? stock : undefined}
          status={isGone(variant) ? "out-of-stock" : known}
        />
      )}
    </div>
  );
});

export interface BuyBoxQuantityOwnProps {
  /** What stands beside it, such as a BuyBoxStock. */
  children?: ReactNode | undefined;
}

export type BuyBoxQuantityProps = BuyBoxQuantityOwnProps &
  Omit<QuantityStepperProps, "value" | "defaultValue" | "onValueChange" | "max">;

/** How many of it. It goes no higher than what is in stock, and says so when it had to go down. */
export const BuyBoxQuantity = forwardRef<HTMLDivElement, BuyBoxQuantityProps>(
  function BuyBoxQuantity({ disabled, className, children, ...props }, ref) {
    const box = useBox("BuyBoxQuantity");
    const { words, quantity, max, availability, isFewer } = box;
    return (
      <Field className={className}>
        <FieldLabel>{words.quantity}</FieldLabel>
        <div
          data-slot="buy-box-quantity"
          className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1"
        >
          <QuantityStepper
            ref={ref}
            itemName={box.product.name}
            locale={box.money.locale}
            {...props}
            value={quantity}
            max={max}
            disabled={disabled || availability === "sold-out"}
            onValueChange={box.setQuantity}
          />
          {children}
        </div>
        {isFewer && (
          <p data-slot="buy-box-fewer" className="m-0 text-muted-foreground text-sm">
            {words.fewer(quantity)}
          </p>
        )}
      </Field>
    );
  },
);

export interface BuyBoxActionOwnProps {
  /**
   * Only the button, for a Sticky Buy Bar. The reason of an error and the notice for what is sold out
   * stand at the other BuyBoxAction, where this one leads to. Default `false`.
   */
  buttonOnly?: boolean | undefined;
  /** What stands beside the button, such as a Wishlist Button. */
  children?: ReactNode | undefined;
}

export type BuyBoxActionProps = BuyBoxActionOwnProps &
  Omit<
    AddToCartButtonProps,
    | "onAdd"
    | "onError"
    | "confirmFor"
    | "availability"
    | "onUnavailablePress"
    | "quantity"
    | "onQuantityChange"
    | "max"
    | "stepperLabels"
  >;

/**
 * The Add to Cart Button. It is never out of use for a missing size: a press leads there. For what is
 * sold out it takes an email address, when the BuyBox has `onNotify`.
 */
export const BuyBoxAction = forwardRef<HTMLElement, BuyBoxActionProps>(function BuyBoxAction(
  { buttonOnly = false, children, status, labels, className, onClick, ...props },
  ref,
) {
  const box = useBox("BuyBoxAction");
  const { availability, words, run, press, notice, variant } = box;
  const id = useId();
  const isMissing = availability === "choose" || availability === "sold-out";
  // It ended while another one was chosen, which nothing has gone wrong with.
  const isOther = run?.ended === "error" && run.item !== box.item;
  const isOwn = run?.by === id || box.status === "pending";
  const own = isOwn && !isOther ? box.status : "idle";
  const isNoted = variant !== undefined && notice.noted[variant.id] !== undefined;
  const hasNotice =
    !buttonOnly && availability === "sold-out" && notice.send && (notice.isOpen || isNoted);

  const button = (
    <AddToCartButton
      ref={ref}
      size={buttonOnly ? "md" : "lg"}
      fullWidth={!buttonOnly}
      itemName={own === "idle" ? box.item : run?.item}
      {...props}
      className={
        buttonOnly
          ? className
          : // Room for "Choose a colour" beside a heart on the smallest phones.
            "min-w-0 flex-1 [&_[data-slot=add-to-cart-button-button]]:px-3"
      }
      availability={availability}
      status={status ?? own}
      labels={{
        ...(box.next && { choose: box.next }),
        notify: words.notify,
        ...(run && { errorMessage: () => run.reason ?? words.failed }),
        ...labels,
      }}
      onUnavailablePress={
        availability === "choose" || notice.send ? () => void press(id) : undefined
      }
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || isMissing) return;
        event.preventDefault();
        void press(id);
      }}
    />
  );
  if (buttonOnly) return button;
  return (
    <div data-slot="buy-box-action" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div data-slot="buy-box-action-row" className="flex min-w-0 items-start gap-2">
        {hasNotice ? <Notice /> : button}
        {children}
      </div>
      {run?.ended === "error" && (
        // The button that was pressed says it aloud. One of your own can't.
        <InlineMessage tone="error" live={run.by && !isOther ? false : "assertive"}>
          {isOther ? `${run.item}: ${run.reason}` : run.reason}
        </InlineMessage>
      )}
    </div>
  );
});

/** Asks for the address to write to, and then says what was noted. */
function Notice() {
  const { variant, item, words, notice } = useBox("BuyBoxAction");
  const { noted, send, takePlace } = notice;
  const [email, setEmail] = useState("");
  const [isSending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>();
  const known = variant && noted[variant.id];
  if (known !== undefined) {
    return (
      <p
        ref={takePlace}
        tabIndex={-1}
        data-slot="buy-box-noted"
        className={cn(
          "m-0 min-w-0 flex-1 rounded-lg bg-muted px-4 py-2.5 text-sm/6 wrap-anywhere",
          focusRing,
        )}
      >
        {words.noted(known, item)}
      </p>
    );
  }
  return (
    <Form
      errors={errors}
      className="min-w-0 flex-1 gap-3"
      onFormSubmit={async () => {
        if (isSending) return;
        setSending(true);
        const answer = await send?.(email);
        setSending(false);
        setErrors(answer?.error ? { email: answer.error } : undefined);
      }}
    >
      <Field name="email">
        <FieldLabel>{words.email}</FieldLabel>
        <EmailField
          ref={takePlace}
          size="lg"
          required
          autoComplete="email"
          defaultValue={email}
          onValueChange={setEmail}
        />
        <FieldDescription>{words.emailHint}</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit" size="lg" loading={isSending}>
        {words.notify}
      </Button>
    </Form>
  );
}

export type BuyBoxDeliveryProps = DeliveryEstimateProps;

/** When it would be there: a Delivery Estimate. Nothing is promised for what is sold out. */
export const BuyBoxDelivery = forwardRef<HTMLElement, BuyBoxDeliveryProps>(
  function BuyBoxDelivery(props, ref) {
    const { availability, money } = useBox("BuyBoxDelivery");
    if (availability === "sold-out") return null;
    return <DeliveryEstimate ref={ref} {...money} {...props} />;
  },
);

export interface BuyBoxPromise {
  /** An icon, such as one of lucide-react. */
  icon?: ReactNode | undefined;
  /** What you promise: "Free returns for 30 days". */
  text: string;
  /** Where the small print is. */
  href?: string | undefined;
}

export interface BuyBoxPromisesOwnProps {
  /** Two to four of them are read, more are not. */
  items: readonly BuyBoxPromise[];
}

export type BuyBoxPromisesProps = BuyBoxPromisesOwnProps &
  Omit<ComponentPropsWithoutRef<"ul">, "children">;

/** What the shop stands for, in a few small lines: returns, repairs, who sends it. */
export const BuyBoxPromises = forwardRef<HTMLUListElement, BuyBoxPromisesProps>(
  function BuyBoxPromises({ items, className, ...props }, ref) {
    return (
      <ul
        ref={ref}
        {...props}
        data-slot="buy-box-promises"
        className={cn(
          "m-0 flex min-w-0 list-none flex-col gap-1 p-0 text-muted-foreground text-sm",
          className,
        )}
      >
        {items.map(({ icon, text, href }) => (
          <li
            key={text}
            data-slot="buy-box-promise"
            className="flex min-h-6 min-w-0 items-start gap-2.5 leading-6 [&_svg]:size-4"
          >
            {icon != null && (
              <span
                aria-hidden="true"
                data-slot="buy-box-promise-icon"
                className="flex h-6 shrink-0 items-center"
              >
                {icon}
              </span>
            )}
            {href === undefined ? (
              <span data-slot="buy-box-promise-text" className="min-w-0 wrap-anywhere">
                {text}
              </span>
            ) : (
              <a
                {...linkTo(href)}
                data-slot="buy-box-promise-link"
                className={cn(
                  "min-w-0 rounded-sm text-inherit underline decoration-current/40 underline-offset-4 wrap-anywhere hover:text-foreground",
                  focusRing,
                )}
              >
                {text}
              </a>
            )}
          </li>
        ))}
      </ul>
    );
  },
);
