"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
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
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { MoneyProvider, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type MoneyAmount, sumMoney } from "../../lib/money.js";
import { linkTo } from "../../lib/script-address.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { AddToCartButton } from "./add-to-cart-button.js";
import { Checkbox } from "./checkbox.js";
import { Fieldset, FieldsetLegend } from "./field.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { InlineMessage } from "./inline-message.js";
import { Price, PriceGroup, PriceSaving } from "./price.js";

type Layout = "row" | "list";
type Size = "sm" | "md";

export interface BundlePickerLabels {
  /** Stands below the thing that can't be left out. Default "This product". */
  required: string;
  /** Before the price for all. Default "Total for 3", and "Total" for one thing or none. */
  total: (count: number) => string;
  /** The button. Default "Add 3 to cart", "Add to cart" for one, "Nothing chosen" for none. */
  add: (count: number) => string;
  /** The button while something still has to be chosen. Default "Choose options". */
  choose: string;
  /** What an item with `missing` says after a press on the button. Default "Choose an option first". */
  missing: string;
  /** When too few are taken for the price of the set. Default "The set price starts at 2 items". */
  tooFew: (minItems: number) => string;
  /** What a screen reader reads after a change. Default "3 items, €449.00". */
  changed: (chosen: { count: number; price: string }) => string;
}

const defaultLabels: BundlePickerLabels = {
  required: "This product",
  total: (count) => (count > 1 ? `Total for ${count}` : "Total"),
  add: (count) =>
    count > 1 ? `Add ${count} to cart` : count === 1 ? "Add to cart" : "Nothing chosen",
  choose: "Choose options",
  missing: "Choose an option first",
  tooFew: (minItems) => `The set price starts at ${minItems} items`,
  changed: ({ count, price }) => `${count === 1 ? "1 item" : `${count} items`}, ${price}`,
};

/** What the total has to know of an item. */
interface Rule {
  price: MoneyAmount;
  was: MoneyAmount | null | undefined;
  required: boolean;
  disabled: boolean;
  missing: boolean;
}
type Rules = ReadonlyMap<string, Rule>;

interface BundleContextValue {
  taken: readonly string[];
  rules: Rules;
  setRule: (value: string, rule: Rule | null) => void;
  take: (value: string, isTaken: boolean, event: Event) => void;
  /** Leads to the first item that lacks something. */
  showMissing: () => void;
  /** Whether what is missing is marked. */
  isAsked: boolean;
  /** Goes up with each press of a person, so that only those are read out. */
  presses: number;
  say: (message: string) => void;
  layout: Layout;
  size: Size;
  disabled: boolean;
  words: BundlePickerLabels;
}

const BundleContext = createContext<BundleContextValue | null>(null);

function useBundle(part: string): BundleContextValue {
  const bundle = useContext(BundleContext);
  if (!bundle) throw new Error(`${part} has to stand in a BundlePicker.`);
  return bundle;
}

const ruleOf = ({
  price,
  was,
  required = false,
  disabled = false,
  missing = false,
}: BundlePickerItemOwnProps): Rule => ({
  price,
  was,
  required,
  disabled,
  missing: missing !== false && missing !== "",
});

/**
 * The items among the children, so that the server's page has the right sum. One in a component of its
 * own isn't found here: it says so itself once it is mounted.
 */
function readRules(children: ReactNode, rules = new Map<string, Rule>()): Map<string, Rule> {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const { props, type } = child as ReactElement<{ children?: ReactNode }>;
    if (type === BundlePickerItem) {
      const own = props as BundlePickerItemProps;
      rules.set(own.value, ruleOf(own));
    } else readRules(props.children, rules);
  });
  return rules;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export interface BundlePickerOwnProps {
  /** The ids of what is taken, when you keep it yourself. Null takes only what is `required`. */
  value?: readonly string[] | null | undefined;
  /**
   * What is taken at the start, and after a form's reset. Default none but what is `required`: name the
   * others only if you want them taken unasked.
   */
  defaultValue?: readonly string[] | undefined;
  /** Runs for each press, with the ids of all that is taken, in the order of the items. */
  onValueChange?: ((value: string[], details: { event: Event }) => void) | undefined;
  /** Pictures joined by plus signs, or rows below each other. Default `"row"`. */
  layout?: Layout | undefined;
  /** Pictures of 88 or 112px, in a list 40 or 56px. Default `"md"`. */
  size?: Size | undefined;
  /** The title, which names the group. Default "Often bought together". */
  label?: ReactNode | undefined;
  /** Sends the ids of what is taken with a form. */
  name?: string | undefined;
  /** Nothing can be changed. Default `false`. */
  disabled?: boolean | undefined;
  /** An ISO 4217 code such as "EUR". Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** The language of the prices. Default: the MoneyProvider's, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The other words, for another language. */
  labels?: Partial<BundlePickerLabels> | undefined;
}

export type BundlePickerProps = BundlePickerOwnProps &
  Omit<HTMLAttributes<HTMLFieldSetElement>, keyof BundlePickerOwnProps>;

/**
 * Offers things that go together, each to take or to leave, with one price for all. With a single item
 * it shows nothing: a bundle of one is none.
 */
export const BundlePicker = forwardRef<HTMLFieldSetElement, BundlePickerProps>(
  function BundlePicker({ currency, locale, ...props }, ref) {
    return (
      <MoneyProvider currency={currency} locale={locale}>
        <Picker ref={ref} {...props} />
      </MoneyProvider>
    );
  },
);

const nothing: readonly string[] = [];

const Picker = forwardRef<HTMLFieldSetElement, Omit<BundlePickerProps, "currency" | "locale">>(
  function Picker(
    {
      value,
      defaultValue = nothing,
      onValueChange,
      layout = "row",
      size = "md",
      label = "Often bought together",
      name,
      disabled = false,
      labels,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLFieldSetElement>(null);
    const { key, ref } = useFormReset(useMergedRefs<HTMLFieldSetElement>(root, forwardedRef));
    const [chosen, setChosen] = useResetValue(key, value, defaultValue, same);
    const [rules, setRules] = useState<Rules>(() => readRules(children));
    const [presses, setPresses] = useState(0);
    const [isAsked, setAsked] = useState(false);
    const { announce, region } = useAnnounce();

    const taken = useMemo(
      () =>
        [...rules].flatMap(([id, rule]) =>
          !rule.disabled && (rule.required || chosen?.includes(id)) ? [id] : [],
        ),
      [rules, chosen],
    );

    const setRule = useCallback((id: string, rule: Rule | null) => {
      setRules((rules) => {
        if (same(rules.get(id), rule ?? undefined)) return rules;
        // One that is known keeps its place.
        const next = new Map(rules);
        if (rule) next.set(id, rule);
        else next.delete(id);
        return next;
      });
    }, []);

    /** Presses that come before the next render build on each other. */
    const latest = useRef(taken);
    useIsomorphicLayoutEffect(() => {
      latest.current = taken;
    });
    const take = useStableCallback((id: string, isTaken: boolean, event: Event) => {
      const next = [...rules.keys()].filter((each) =>
        each === id ? isTaken : latest.current.includes(each),
      );
      latest.current = next;
      setChosen(next);
      setPresses((count) => count + 1);
      onValueChange?.(next, { event });
    });

    const showMissing = useStableCallback(() => {
      setAsked(true);
      const first = taken.find((id) => rules.get(id)?.missing);
      const items = root.current?.querySelectorAll<HTMLElement>("[data-bundle-item]") ?? [];
      const item = [...items].find((each) => each.dataset.bundleItem === first);
      const options = item?.querySelector("[data-slot=bundle-picker-options]");
      const [target] = options ? tabbableIn(options) : [];
      target?.focus({ focusVisible: true } as FocusOptions);
      const reason = item?.dataset.missing;
      if (reason) announce(reason);
    });

    // The words are strings and functions that are written anew at each render of the page.
    const words = { ...defaultLabels, ...labels };
    const context: BundleContextValue = {
      taken,
      rules,
      setRule,
      take,
      showMissing,
      isAsked,
      presses,
      say: announce,
      layout,
      size,
      disabled,
      words,
    };

    return (
      <Fieldset
        ref={ref}
        data-slot="bundle-picker"
        data-layout={layout}
        data-size={size}
        disabled={disabled}
        // Not taken out of the page: the items have to stay to say when there are two.
        hidden={rules.size === 1}
        className={cn(
          "@container/bundle relative m-0 w-full min-w-0 gap-4 border-0 p-0 text-foreground [[hidden]]:hidden",
          className,
        )}
        {...props}
      >
        <FieldsetLegend data-slot="bundle-picker-label" className="text-base">
          {label}
        </FieldsetLegend>
        <div
          data-slot="bundle-picker-body"
          className={cn("flex min-w-0", layout === "row" ? "flex-wrap gap-y-6" : "flex-col")}
        >
          <BundleContext.Provider value={context}>{children}</BundleContext.Provider>
        </div>
        {name &&
          taken.map((id) => (
            <input key={id} type="hidden" name={name} value={id} disabled={disabled} />
          ))}
        {region}
      </Fieldset>
    );
  },
);

export interface BundlePickerItemOwnProps {
  /** Its id in the value. */
  value: string;
  /** What it is called. With the price it names the checkbox. */
  name: string;
  /** What one costs. */
  price: MoneyAmount;
  /** What it cost before. */
  was?: MoneyAmount | null | undefined;
  /** The address of a picture, or a drawing of your own. */
  image?: ReactNode | undefined;
  /** The address of its page: the name is a link then, which doesn't tick the box. */
  href?: string | undefined;
  /** It can't be left out, as the product of the page itself. Default `false`. */
  required?: boolean | undefined;
  /** It can't be taken now, and counts for nothing. Default `false`. */
  disabled?: boolean | undefined;
  /** Why it can't be taken, such as "Sold out". */
  reason?: ReactNode | undefined;
  /**
   * Whether something in `children` still has to be chosen, or what: "Choose a size". While it is
   * taken, the button leads there and adds nothing. Default `false`.
   */
  missing?: boolean | string | undefined;
  /** Its options, such as a select with sizes. */
  children?: ReactNode | undefined;
}

export type BundlePickerItemProps = BundlePickerItemOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof BundlePickerItemOwnProps>;

const pictures: Record<Layout, Record<Size, string>> = {
  // Two beside each other also where there is little room.
  row: { sm: "size-22", md: "size-28 @max-[24rem]/bundle:size-22" },
  list: { sm: "size-10", md: "size-14" },
};
const columns: Record<Size, string> = { sm: "w-22", md: "w-28 @max-[24rem]/bundle:w-22" };
const texts: Record<Size, string> = {
  sm: "text-[0.8125rem] leading-5",
  md: "text-sm leading-5",
};

/** One thing of the bundle, with its checkbox. */
export const BundlePickerItem = forwardRef<HTMLDivElement, BundlePickerItemProps>(
  function BundlePickerItem(
    {
      value,
      name,
      price,
      was,
      image,
      href,
      required = false,
      disabled = false,
      reason,
      missing = false,
      children,
      className,
      ...props
    },
    ref,
  ) {
    const bundle = useBundle("BundlePickerItem");
    const { setRule, layout, size, words, taken } = bundle;
    const id = useId();
    const lacks = missing !== false && missing !== "";
    useIsomorphicLayoutEffect(
      () => setRule(value, { price, was, required, disabled, missing: lacks }),
      [setRule, value, price, was, required, disabled, lacks],
    );
    useIsomorphicLayoutEffect(() => () => setRule(value, null), [setRule, value]);

    const isTaken = taken.includes(value);
    const isRow = layout === "row";
    const hasOptions = children != null && children !== false;
    const note = disabled ? reason : required ? words.required : null;
    const hasNote = note != null && note !== false && note !== "";
    const missingText = missing === true ? words.missing : missing || "";
    const isWrong = lacks && isTaken && bundle.isAsked;

    const picture = (
      <span
        data-slot="bundle-picker-picture"
        className={cn(
          "block shrink-0 overflow-hidden rounded-(--glowyx-bundle-picker-radius,--theme(--radius-lg)) bg-muted transition-opacity duration-150 motion-reduce:transition-none [&>*]:size-full [&>:is(img,svg)]:block",
          pictures[layout][size],
          !isTaken && "opacity-45",
        )}
      >
        {typeof image === "string" ? (
          <Image src={image} alt="" ratio={1} className="rounded-none" />
        ) : (
          (image ?? <ImagePlaceholder render={<span />} kind="product" size="sm" />)
        )}
      </span>
    );
    const checkbox = (
      <Checkbox
        checked={isTaken}
        disabled={disabled || required || bundle.disabled}
        aria-labelledby={`${id}-name ${id}-price`}
        aria-describedby={
          [hasNote && `${id}-note`, isWrong && `${id}-missing`].filter(Boolean).join(" ") ||
          undefined
        }
        onCheckedChange={(next, { event }) => bundle.take(value, next, event)}
        className={cn(
          isRow && "absolute start-2 top-2 z-1",
          // It is taken for good, which isn't the same as out of use.
          required && !disabled && "data-disabled:cursor-default data-disabled:opacity-100",
        )}
      />
    );
    const title = (
      <span
        id={`${id}-name`}
        data-slot="bundle-picker-name"
        className={cn("min-w-0 font-medium wrap-anywhere", !isTaken && "text-muted-foreground")}
      >
        {href ? (
          <a
            data-slot="bundle-picker-link"
            {...linkTo(href)}
            className="rounded-sm text-inherit underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            {name}
          </a>
        ) : (
          name
        )}
      </span>
    );
    const cost = (
      <Price
        id={`${id}-price`}
        value={price}
        was={was}
        size="sm"
        tone={isTaken ? "default" : "muted"}
        className={isRow ? "font-normal" : "shrink-0 text-end font-normal"}
      />
    );
    const press =
      disabled || required || bundle.disabled ? "" : "cursor-(--glowyx-cursor-action,pointer)";
    const noteNode = hasNote && (
      <span
        id={`${id}-note`}
        data-slot="bundle-picker-note"
        className="min-w-0 text-muted-foreground text-xs wrap-anywhere"
      >
        {note}
      </span>
    );
    const below = (
      <>
        {hasOptions && !disabled && (
          <div data-slot="bundle-picker-options" className="mt-1 min-w-0">
            {children}
          </div>
        )}
        {isWrong && (
          <InlineMessage
            id={`${id}-missing`}
            data-slot="bundle-picker-missing"
            tone="error"
            className="text-destructive"
          >
            {missingText}
          </InlineMessage>
        )}
      </>
    );

    return (
      <div
        ref={ref}
        data-slot="bundle-picker-item"
        data-bundle-item={value}
        data-missing={lacks ? missingText : undefined}
        data-selected={isTaken ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "group/item flex min-w-0",
          texts[size],
          !isRow && [
            "border-border border-t [&:not(:has(~[data-slot=bundle-picker-item]))]:border-b",
            size === "sm" ? "py-2" : "py-3",
          ],
          className,
        )}
        {...props}
      >
        {isRow ? (
          <>
            <div
              data-slot="bundle-picker-column"
              className={cn("flex min-w-0 flex-col gap-1", columns[size])}
            >
              {/* Around the link too: a press on that opens the page and passes the box by. */}
              {/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox in it is the control */}
              <label
                data-slot="bundle-picker-press"
                className={cn("relative flex flex-col gap-0.5", press)}
              >
                {checkbox}
                {picture}
                <span data-slot="bundle-picker-text" className="mt-1.5 flex min-w-0 flex-col">
                  {title}
                  {cost}
                </span>
              </label>
              {noteNode}
              {below}
            </div>
            {/* At the end of an item, so that no line begins with one. */}
            <span
              aria-hidden="true"
              data-slot="bundle-picker-plus"
              className={cn(
                "flex w-8 @max-[24rem]/bundle:w-6 shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-4 [[data-slot=bundle-picker-item]:not(:has(~[data-slot=bundle-picker-item]))>&]:hidden",
                size === "sm" ? "h-22" : "h-28 @max-[24rem]/bundle:h-22",
              )}
            >
              <PlusIcon />
            </span>
          </>
        ) : (
          <div data-slot="bundle-picker-column" className="flex min-w-0 flex-1 flex-col">
            {/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox in it is the control */}
            <label
              data-slot="bundle-picker-press"
              className={cn("flex min-w-0 items-center gap-3", press)}
            >
              {checkbox}
              {picture}
              <span
                data-slot="bundle-picker-text"
                className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4"
              >
                <span data-slot="bundle-picker-title" className="flex min-w-0 flex-col">
                  {title}
                  {noteNode}
                </span>
                {cost}
              </span>
            </label>
            <div
              data-slot="bundle-picker-below"
              className={cn(
                "flex min-w-0 flex-col items-start gap-1",
                size === "sm" ? "ps-20" : "ps-24",
              )}
            >
              {below}
            </div>
          </div>
        )}
      </div>
    );
  },
);

export interface BundlePickerTotalOwnProps {
  /**
   * What all that is taken costs together, from your server. Default: the exact sum of the prices. With
   * fewer than `minItems` taken it is left out, and the sum shows.
   */
  total?: MoneyAmount | null | undefined;
  /** What they cost one by one. Default: worked out from the items. It shows only above the total. */
  was?: MoneyAmount | null | undefined;
  /** Shows what is saved as an amount or in per cent. Null shows none. Default `"amount"`. */
  saving?: "amount" | "percent" | null | undefined;
  /** From how many things on the price in `total` holds. Default `2`. */
  minItems?: number | undefined;
  /** The new price is on its way: the last one stays, faded. Default `false`. */
  pending?: boolean | undefined;
  /** Puts them in the cart. Return the promise of your request. Without it there is no button. */
  onAdd?: ((value: string[]) => unknown) | undefined;
  /** Runs with what `onAdd` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** A button of your own in place of ours. */
  children?: ReactNode | undefined;
}

export type BundlePickerTotalProps = BundlePickerTotalOwnProps &
  Omit<PartProps<"div">, keyof BundlePickerTotalOwnProps>;

/** The price for all that is taken, what that saves, and the button. */
export const BundlePickerTotal = forwardRef<HTMLDivElement, BundlePickerTotalProps>(
  function BundlePickerTotal(
    {
      total,
      was,
      saving = "amount",
      minItems = 2,
      pending = false,
      onAdd,
      onError,
      children,
      ...props
    },
    ref,
  ) {
    const { taken, rules, presses, say, layout, size, disabled, words, showMissing } =
      useBundle("BundlePickerTotal");
    const { currency = "XXX", format } = useMoney({}, "BundlePickerTotal");
    const count = taken.length;
    const own = taken.flatMap((id) => rules.get(id) ?? []);
    const sum = sumMoney(
      own.map(({ price }) => price),
      currency,
    );
    const isSet = total != null && count >= minItems;
    const former = isSet
      ? sum
      : sumMoney(
          own.map(({ price, was }) => (was != null && Number(was) > Number(price) ? was : price)),
          currency,
        );
    const next = { price: isSet ? total : sum, was: isSet ? (was ?? former) : former };

    const [last, setLast] = useState(next);
    if (!pending && !same(last, next)) setLast(next);
    // While the server works it out, no price that may not hold takes the place of the last one.
    const shown = pending ? last : next;
    const price = format(shown.price);

    const message = `${count} ${price}`;
    const said = useRef(message);
    const sayTotal = useStableCallback(() => say(words.changed({ count, price })));
    useEffect(() => {
      if (pending || said.current === message) return;
      said.current = message;
      // A price that only turns into the visitor's own language is no news.
      if (presses > 0) sayTotal();
    }, [message, pending, presses, sayTotal]);

    const lacks = own.some(({ missing }) => missing);
    const add = words.add(count);
    return usePart(
      "div",
      "bundle-picker-total",
      cn(
        "flex min-w-0 flex-col items-start gap-3",
        layout === "row"
          ? "basis-full @min-[36rem]/bundle:ms-auto @min-[36rem]/bundle:basis-52 @min-[36rem]/bundle:self-center"
          : "pt-4 @min-[28rem]/bundle:flex-row @min-[28rem]/bundle:flex-wrap @min-[28rem]/bundle:items-end @min-[28rem]/bundle:justify-between",
      ),
      {
        ...props,
        children: (
          <>
            <div data-slot="bundle-picker-sum" className="flex min-w-0 flex-col gap-0.5">
              <span data-slot="bundle-picker-count" className="text-muted-foreground text-sm">
                {words.total(count)}
              </span>
              <PriceGroup
                aria-busy={pending || undefined}
                className={cn(
                  "transition-opacity duration-150 motion-reduce:transition-none",
                  pending && "opacity-60",
                )}
              >
                <Price
                  value={shown.price}
                  was={shown.was}
                  free={false}
                  className={size === "sm" ? "text-lg" : "text-xl"}
                />
                {saving && (
                  <PriceSaving
                    now={shown.price}
                    was={shown.was}
                    as={saving}
                    className="bg-success text-success-foreground"
                  />
                )}
              </PriceGroup>
              {total != null && count > 0 && count < minItems && (
                <span
                  data-slot="bundle-picker-too-few"
                  className="text-[0.8125rem] text-muted-foreground leading-5"
                >
                  {words.tooFew(minItems)}
                </span>
              )}
            </div>
            {children ??
              (onAdd && (
                <AddToCartButton
                  size={size}
                  onAdd={() => onAdd([...taken])}
                  onError={onError}
                  availability={lacks ? "choose" : "available"}
                  onUnavailablePress={showMissing}
                  disabled={disabled || count === 0}
                  labels={{ add, choose: words.choose }}
                />
              ))}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-pending": pending ? "" : undefined },
    );
  },
);
