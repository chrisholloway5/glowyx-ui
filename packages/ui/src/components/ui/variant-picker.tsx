"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type ChosenOptions,
  findVariant,
  nearestVariant,
  type OptionState,
  optionStates,
  type ProductOption,
  type ProductVariant,
} from "../../lib/variant-options.js";
import { ColorSwatch } from "./color-swatch-picker.js";
import { FormValue } from "./form-value.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

type Size = "sm" | "md" | "lg";

/** How the values of an option are drawn. */
export type VariantOptionLook = "chip" | "swatch" | "picture" | "select";

/** What there is to say after a change. The names are those that people read. */
export interface VariantPickerMessage {
  /** The other options that had to change, as there is no such pair. */
  moved: readonly { option: string; value: string }[];
  /** The chosen values, such as "Rust" and "M". Empty until they make one variant. */
  names: readonly string[];
  /** The price as it is written, when it is known. */
  price: string | undefined;
  /** What `stockText` says about the variant. */
  stock: string | undefined;
  soldOut: boolean;
}

/** The words that the picker writes itself. */
export interface VariantPickerLabels {
  /** Default "XL, sold out". */
  soldOut: (value: string) => string;
  /** `others` are the values chosen in the other options. Default "Blue, not made in XL". */
  notMade: (value: string, others: readonly string[]) => string;
  /** Beside an option that had to change. Default "changed from 34". */
  changedFrom: (value: string) => string;
  /** What a select says while nothing is chosen. Default "Choose". */
  choose: string;
  /** On the button that shows the rest. Default "+4". */
  more: (count: number) => string;
  /** The same button's name, which begins with what is on it. Default "+4 more, Colour". */
  moreName: (count: number, option: string) => string;
  /** Said to screen readers after a change. Default "Rust, M: €49.00, only 2 left". */
  message: (message: VariantPickerMessage) => string;
}

export interface VariantPickerChangeDetails<Variant extends ProductVariant = ProductVariant> {
  /** What is chosen now, or `undefined` while an option is missing or there is no such variant. */
  variant: Variant | undefined;
  /** The names of the options that have another value now, the pressed one first. */
  changed: string[];
  /** The browser's own event. */
  event: Event;
  /** Leaves everything as it was. */
  cancel: () => void;
}

export interface VariantPickerOwnProps<Variant extends ProductVariant = ProductVariant> {
  /** What can be chosen, in the order in which it is drawn. */
  options: readonly ProductOption[];
  /**
   * What there is. Hand in the same list at each render, and a new one when something in it changes.
   * With an empty list everything can be had, as for goods made to order.
   */
  variants: readonly Variant[];
  /** The chosen value of each option by the option's name, when you control it. */
  value?: ChosenOptions | undefined;
  /** What is chosen at the start, and after a form's reset. Default nothing: a size that nobody chose is ordered by mistake. */
  defaultValue?: ChosenOptions | undefined;
  /** Runs with all that is chosen, once for each press, also when it moves another option. */
  onValueChange?:
    | ((value: Record<string, string>, details: VariantPickerChangeDetails<Variant>) => void)
    | undefined;
  /** Chips and lists of 32, 40 or 44px, swatches of 24, 32 or 40, pictures of 48, 64 or 80. Default `"md"`. */
  size?: Size | undefined;
  /** How many values of an option show at first. The rest are behind a button, but never the chosen one. */
  maxVisible?: number | undefined;
  /**
   * `"hide"` leaves out the values that can't be bought in any combination. What only doesn't go with
   * the other choices is always there, marked. Default `"mark"`.
   */
  unavailable?: "mark" | "hide" | undefined;
  /** Says the variant, its price and its stock to screen readers after a change. Default `true`. */
  announce?: boolean | undefined;
  /** What is said about a variant's stock, such as "only 2 left". */
  stockText?: ((variant: Variant) => string | undefined) | undefined;
  /** The currency of the prices it says. Default: that of a MoneyProvider. Without one, no price is said. */
  currency?: string | undefined;
  /** The language of the prices. Default: that of a MoneyProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Sends the chosen variant's `id` with a form, under this name. A Field's name wins. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /**
   * Holds the form back until a variant is chosen. Default `false`. With an empty list there is never one:
   * then check `value` yourself.
   */
  required?: boolean | undefined;
  /** Takes everything out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<VariantPickerLabels> | undefined;
  /** A VariantOption for each option, to arrange them yourself. Without it all of them are drawn. */
  children?: ReactNode | undefined;
}

export type VariantPickerProps<Variant extends ProductVariant = ProductVariant> = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof VariantPickerOwnProps
> &
  VariantPickerOwnProps<Variant>;

type OptionValue = ProductOption["values"][number];
type Chosen = Record<string, string>;
type Details = Pick<BaseRadioGroup.ChangeEventDetails, "event" | "cancel" | "isCanceled">;

const nameOf = ({ value, label }: OptionValue) => label ?? value;
const titleOf = ({ name, label }: ProductOption) => label ?? name;
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const pickedOf = (value: ChosenOptions): Chosen =>
  Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );

const sameChoice = (a: ChosenOptions, b: ChosenOptions) =>
  [...Object.keys(a), ...Object.keys(b)].every((name) => (a[name] ?? null) === (b[name] ?? null));

const defaultLabels: VariantPickerLabels = {
  soldOut: (value) => `${value}, sold out`,
  notMade: (value, others) =>
    `${value}, not made${others.length > 0 ? ` in ${others.join(" and ")}` : ""}`,
  changedFrom: (value) => `changed from ${value}`,
  choose: "Choose",
  more: (count) => `+${count}`,
  moreName: (count, option) => `+${count} more, ${option}`,
  message: ({ moved, names, price, stock, soldOut }) => {
    const facts = [price, stock ?? (soldOut ? "sold out" : undefined)].filter(Boolean).join(", ");
    return [
      ...moved.map(({ option, value }) => `${option} changed to ${value}.`),
      names.join(", ") + (facts && `: ${facts}`),
    ]
      .join(" ")
      .trim();
  },
};

interface Picker {
  options: readonly ProductOption[];
  chosen: Chosen;
  size: Size;
  maxVisible: number;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  words: VariantPickerLabels;
  /** Before a press on another option moved it. */
  before: Chosen;
  stateOf: (option: ProductOption, value: OptionValue) => OptionState;
  /** The value's name with what is wrong about it. */
  fullName: (option: ProductOption, value: OptionValue) => string;
  choose: (option: ProductOption, value: string, details: Details) => void;
}

const PickerContext = createContext<Picker | null>(null);

interface Option {
  option: ProductOption;
  look: VariantOptionLook;
  maxVisible: number;
  action: ReactNode;
  /** The value that a mouse or the keys are at, to name it before it is chosen. */
  pointed: string | null;
  setPointed: (value: string | null) => void;
}

const OptionContext = createContext<Option | null>(null);

function need<T>(context: T | null, part: string, around: string): T {
  if (context) return context;
  throw new Error(`Glowyx UI: ${part} belongs inside a ${around}.`);
}

/** Without what nobody can buy, whatever else they choose. With nothing left, all of it stays. */
function withoutDead(
  options: readonly ProductOption[],
  variants: readonly ProductVariant[],
  chosen: ChosenOptions,
): readonly ProductOption[] {
  const states = optionStates(options, variants, {});
  const alive = options.map((option) => ({
    ...option,
    values: option.values.filter(
      ({ value }) => states[option.name]?.[value] === "available" || chosen[option.name] === value,
    ),
  }));
  return alive.some(({ values }) => values.length === 0) ? options : alive;
}

const Root = forwardRef<HTMLDivElement, VariantPickerProps>(function VariantPicker(
  {
    options: allOptions,
    variants,
    value,
    defaultValue = {},
    onValueChange,
    size = "md",
    maxVisible = Number.POSITIVE_INFINITY,
    unavailable = "mark",
    announce: speaks = true,
    stockText,
    currency,
    locale,
    name,
    form,
    required = false,
    disabled = false,
    labels,
    children,
    className,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const money = useMoney({ currency, locale }, "VariantPicker");
  const { announce, region } = useAnnounce();
  const root = useRef<HTMLDivElement>(null);
  const { key, ref } = useFormReset(useMergedRefs(root, forwardedRef));
  const [current, setCurrent] = useResetValue<ChosenOptions>(key, value, defaultValue, sameChoice);

  const options = unavailable === "hide" ? withoutDead(allOptions, variants, current) : allOptions;
  // Where there is nothing to choose, nobody has to.
  const chosen: Chosen = {
    ...Object.fromEntries(
      options.flatMap(({ name, values: [only, ...others] }) =>
        only && others.length === 0 ? [[name, only.value]] : [],
      ),
    ),
    ...pickedOf(current),
  };
  const variant = findVariant(variants, chosen);
  const states = optionStates(options, variants, chosen);

  /**
   * The option somebody goes through, what was chosen before that, and where they are now. Who looks at
   * one colour after another keeps their size, also when one of the colours isn't made in it.
   */
  const [run, setRun] = useState<{
    name: string;
    from: Chosen;
    to: Chosen;
    key: number;
    message: string;
  } | null>(null);
  const goesOn = run?.key === key && sameChoice(run.to, chosen) ? run : null;

  // Not in the press itself: an owner may not take it, and then nothing has changed.
  useEffect(() => {
    if (goesOn?.message) announce(goesOn.message);
  }, [goesOn, announce]);

  const findValue = (option: ProductOption, value: string | undefined) =>
    option.values.find((each) => each.value === value);
  const readable = (option: ProductOption, choice: Chosen) => {
    const found = findValue(option, choice[option.name]);
    return found ? nameOf(found) : (choice[option.name] ?? "");
  };
  const stateOf: Picker["stateOf"] = ({ name }, { value }) => states[name]?.[value] ?? "available";

  const choose: Picker["choose"] = (option, value, details) => {
    const from = goesOn?.name === option.name ? goesOn.from : chosen;
    let next: Chosen = { ...from, [option.name]: value };
    if (optionStates(options, variants, next)[option.name]?.[value] === "missing") {
      const near = nearestVariant(variants, options, next, option.name);
      // Only what was chosen moves. An option that is still open stays open.
      if (near)
        next = Object.fromEntries(
          Object.entries(next).map(([name, was]) => [name, near.options[name] ?? was]),
        );
    }
    const others = options.filter(
      (each) => each !== option && next[each.name] !== chosen[each.name],
    );
    const found = findVariant(variants, next);
    onValueChange?.(
      next,
      Object.assign(details, {
        variant: found,
        changed: [option, ...others].map((each) => each.name),
      }),
    );
    if (details.isCanceled) return;
    setCurrent(next);
    const message =
      speaks && (found || others.length > 0)
        ? words.message({
            moved: others.map((each) => ({ option: titleOf(each), value: readable(each, next) })),
            names: found ? options.map((each) => readable(each, next)) : [],
            price:
              found?.price !== undefined && money.currency ? money.format(found.price) : undefined,
            stock: found && stockText?.(found),
            soldOut: found?.available === false,
          })
        : "";
    setRun({ name: option.name, from, to: next, key, message });
  };

  /** What a form gives the focus to: the first option that is still open. */
  const focusRef = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        const own = "[data-slot=variant-option-value],[data-slot=variant-option-select]";
        const all = [...(root.current?.querySelectorAll<HTMLElement>(own) ?? [])];
        return (
          all.find((each) => each.closest("[data-slot=variant-option][data-open]")) ??
          all[0] ??
          null
        );
      },
    }),
    [],
  );

  return (
    <FormValue
      value={variant?.id ?? null}
      name={name}
      form={form}
      required={required}
      disabled={disabled}
      focusRef={focusRef}
    >
      {(field) => (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
        <div
          role="group"
          {...props}
          ref={ref}
          data-slot="variant-picker"
          data-size={size}
          data-invalid={field.invalid ? "" : undefined}
          aria-labelledby={labelledBy ?? field["aria-labelledby"]}
          aria-describedby={
            [describedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined
          }
          className={cn("relative flex w-full min-w-0 flex-col gap-5", className)}
          onFocus={(event) => {
            onFocus?.(event);
            field.onFocus(event);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            field.onBlur(event);
          }}
        >
          <PickerContext.Provider
            value={{
              options,
              chosen,
              size,
              maxVisible,
              disabled: field.disabled,
              required,
              invalid: field.invalid,
              words,
              // The option that was pressed changed because somebody wanted it to.
              before: goesOn
                ? { ...goesOn.from, [goesOn.name]: goesOn.to[goesOn.name] ?? "" }
                : chosen,
              stateOf,
              fullName: (option, value) => {
                const state = stateOf(option, value);
                if (state === "available") return nameOf(value);
                if (state === "sold-out") return words.soldOut(nameOf(value));
                const others = options.filter(
                  (each) => each !== option && each.values.length > 1 && chosen[each.name],
                );
                return words.notMade(
                  nameOf(value),
                  others.map((each) => readable(each, chosen)),
                );
              },
              choose,
            }}
          >
            {children ??
              options.map((option) => <VariantOption key={option.name} name={option.name} />)}
          </PickerContext.Provider>
          {region}
        </div>
      )}
    </FormValue>
  );
});

// forwardRef loses the type of the variants, so that onValueChange would give back less than it was given.
/** Lets people choose colour, size and more, and shows what is sold out and what was never made. */
export const VariantPicker = Root as <Variant extends ProductVariant>(
  props: VariantPickerProps<Variant> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export interface VariantOptionOwnProps {
  /** Which of the picker's options. */
  name: string;
  /** Default `"swatch"` when the values have a colour, `"picture"` when they have an image, else `"chip"`. */
  look?: VariantOptionLook | undefined;
  /** As on VariantPicker, for this option alone. */
  maxVisible?: number | undefined;
  /** Stands at the end of the label's line, such as a link to the size guide. */
  action?: ReactNode | undefined;
  /** Default: the label and the values. */
  children?: ReactNode | undefined;
}

export type VariantOptionProps = VariantOptionOwnProps &
  Omit<PartProps<"div">, keyof VariantOptionOwnProps>;

/** One option, such as the colour. With a single value it is text, as there is nothing to choose. */
export const VariantOption = forwardRef<HTMLElement, VariantOptionProps>(function VariantOption(
  { name, look: ownLook, maxVisible, action, children, ...props },
  ref,
) {
  const picker = need(useContext(PickerContext), "VariantOption", "VariantPicker");
  const [pointed, setPointed] = useState<string | null>(null);
  const option = picker.options.find((each) => each.name === name) ?? { name, values: [] };
  const has = (key: "color" | "image") => option.values.some((value) => value[key]);
  const look = ownLook ?? (has("color") ? "swatch" : has("image") ? "picture" : "chip");
  const element = usePart(
    "div",
    "variant-option",
    "flex min-w-0 flex-col gap-2",
    {
      ...props,
      children: (
        <OptionContext.Provider
          value={{
            option,
            look,
            maxVisible: maxVisible ?? picker.maxVisible,
            action,
            pointed,
            setPointed,
          }}
        >
          {children ?? (
            <>
              <VariantOptionLabel />
              <VariantOptionValues />
            </>
          )}
        </OptionContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": look, "data-open": picker.chosen[name] ? undefined : "" },
  );
  return option.values.length === 0 ? null : element;
});

export type VariantOptionLabelProps = PartProps<"div">;

/** The option's name, what is chosen, and the option's `action`. */
export const VariantOptionLabel = forwardRef<HTMLElement, VariantOptionLabelProps>(
  function VariantOptionLabel({ children, ...props }, ref) {
    const picker = need(useContext(PickerContext), "VariantOptionLabel", "VariantPicker");
    const context = need(useContext(OptionContext), "VariantOptionLabel", "VariantOption");
    const { option, look, action, pointed } = context;
    const named = (value: string | null | undefined) => {
      const found = option.values.find((each) => each.value === value);
      // An only value is a fact about the product. What doesn't fit is the choice of another option.
      return found && (option.values.length > 1 ? picker.fullName(option, found) : nameOf(found));
    };
    const chosen = picker.chosen[option.name];
    const before = picker.before[option.name];
    const was = before !== chosen && option.values.find((each) => each.value === before);
    return usePart(
      "div",
      "variant-option-label",
      "flex min-h-6 flex-wrap items-center gap-x-2 text-sm",
      {
        ...props,
        children: (
          <>
            <span data-slot="variant-option-name" className="min-w-0 font-medium wrap-anywhere">
              {children ?? titleOf(option)}
            </span>
            <span
              // Or a page from right to left writes "ml 250".
              dir="auto"
              data-slot="variant-option-chosen"
              className="min-w-0 wrap-anywhere text-muted-foreground"
            >
              {named(pointed) ?? (look === "select" ? null : named(chosen))}
            </span>
            {was && !pointed && (
              <span
                data-slot="variant-option-before"
                className="min-w-0 rounded-sm bg-muted px-1.5 text-xs/5 wrap-anywhere forced-colors:border"
              >
                {picker.words.changedFrom(nameOf(was))}
              </span>
            )}
            {action !== undefined && action !== null && (
              <span data-slot="variant-option-action" className="ms-auto flex">
                {action}
              </span>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

const chipSizes = {
  sm: "min-h-8 min-w-8 px-2.5 text-[0.8125rem]",
  md: "min-h-10 min-w-10 px-3.5 text-sm",
  lg: "min-h-11 min-w-11 px-4 text-base",
};
const pictureSizes = {
  sm: "size-(--glowyx-variant-picker-picture-size,--spacing(12))",
  md: "size-(--glowyx-variant-picker-picture-size,--spacing(16))",
  lg: "size-(--glowyx-variant-picker-picture-size,--spacing(20))",
};
const chipCorners =
  "rounded-(--glowyx-variant-picker-radius,min(calc(var(--radius)*0.625),0.75rem))";

const frameClasses = [
  "relative isolate inline-flex max-w-full shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center border",
  "transition-[border-color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  // Dashes say that there is no such pair, chosen or not.
  "data-missing:border-dashed",
  "forced-colors:data-checked:border-[Highlight] forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
].join(" ");

/** A border of its own, for chips and pictures. */
const boxClasses = [
  "border-input bg-background text-foreground data-missing:border-muted-foreground",
  "[@media(hover:hover)]:not-data-checked:not-data-disabled:hover:border-muted-foreground",
  "[[aria-invalid=true]_&]:border-destructive",
  "data-checked:border-primary data-checked:inset-ring data-checked:inset-ring-primary data-missing:inset-ring-0",
  "data-checked:bg-[color-mix(in_oklab,var(--primary)_8%,var(--background))]",
].join(" ");

/** Around a swatch the border stands off, so that it is seen beside any colour. */
const swatchClasses = [
  "rounded-full border-2 border-transparent p-[3px] data-missing:border-muted-foreground",
  "[@media(hover:hover)]:not-data-checked:not-data-disabled:hover:border-input",
  "[[aria-invalid=true]_&]:border-destructive",
  "data-checked:border-primary",
].join(" ");

/** From corner to corner. An element and no gradient, which forced colours would take away. */
function Line({ halo }: { halo: boolean }) {
  const corner = { x1: 0, y1: 100, x2: 100, y2: 0, vectorEffect: "non-scaling-stroke" } as const;
  return (
    <svg
      aria-hidden="true"
      data-slot="variant-option-line"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 -z-1 size-full overflow-hidden rounded-[inherit] text-input data-halo:z-1 data-halo:text-foreground forced-colors:text-[GrayText]"
      data-halo={halo ? "" : undefined}
    >
      {halo && <line {...corner} strokeWidth="4" stroke="var(--background)" />}
      <line {...corner} strokeWidth="1" stroke="currentColor" />
    </svg>
  );
}

/** The value's picture, or its name while there is none. */
function Tile({ src, name }: { src: string | undefined; name: string }) {
  const { status, ...image } = useImageStatus(src);
  if (!src || status === "error")
    return (
      <span
        dir="auto"
        data-slot="variant-option-text"
        className="line-clamp-3 px-1 text-center text-xs/tight wrap-anywhere"
      >
        {name}
      </span>
    );
  return (
    <img
      {...image}
      data-slot="variant-option-picture"
      src={src}
      alt=""
      className="size-full rounded-[inherit] object-cover"
    />
  );
}

export interface VariantOptionValueOwnProps {
  /** Which of the option's values. */
  value: string;
}

export type VariantOptionValueProps = VariantOptionValueOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, keyof VariantOptionValueOwnProps | "children">;

/** One value, as a chip, a swatch or a picture. Goes in VariantOptionValues, to arrange them yourself. */
export const VariantOptionValue = forwardRef<HTMLElement, VariantOptionValueProps>(
  function VariantOptionValue(
    { value: given, className, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props },
    ref,
  ) {
    const picker = need(useContext(PickerContext), "VariantOptionValue", "VariantPicker");
    const context = need(useContext(OptionContext), "VariantOptionValue", "VariantOption");
    const { option, look, setPointed } = context;
    const { size } = picker;
    const value = option.values.find((each) => each.value === given);
    if (!value) return null;
    const name = nameOf(value);
    const state = picker.stateOf(option, value);
    const soldOut = state === "sold-out";
    const { color } = value;
    const drawn = look === "swatch" && !color ? "chip" : look;
    return (
      // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to the
      // group.
      <BaseField.Root render={contentsOnly}>
        <BaseRadio.Root
          aria-label={picker.fullName(option, value)}
          {...props}
          ref={ref}
          value={given}
          data-slot="variant-option-value"
          data-variant={drawn}
          data-sold-out={soldOut ? "" : undefined}
          data-missing={state === "missing" ? "" : undefined}
          onPointerEnter={(event) => {
            onPointerEnter?.(event);
            if (event.pointerType !== "touch") setPointed(given);
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            setPointed(null);
          }}
          onFocus={(event) => {
            onFocus?.(event);
            if (event.currentTarget.matches(":focus-visible")) setPointed(given);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            setPointed(null);
          }}
          className={cn(
            frameClasses,
            drawn === "swatch" ? swatchClasses : [boxClasses, chipCorners],
            drawn === "chip" && [chipSizes[size], "py-1 font-medium"],
            drawn === "chip" && state !== "available" && "text-muted-foreground",
            drawn === "picture" && [pictureSizes[size], "p-0.5"],
            className,
          )}
        >
          {drawn === "chip" ? (
            <span dir="auto" data-slot="variant-option-text" className="min-w-0 wrap-anywhere">
              {name}
            </span>
          ) : (
            <span
              data-slot="variant-option-face"
              className={cn(
                "relative flex items-center justify-center",
                drawn === "swatch"
                  ? "rounded-full"
                  : "size-full rounded-[calc(var(--glowyx-variant-picker-radius,min(calc(var(--radius)*0.5+2px),calc(0.625rem+2px)))-2px)] bg-muted",
                state !== "available" && "opacity-70",
              )}
            >
              {drawn === "swatch" ? (
                <ColorSwatch
                  name=""
                  size={size}
                  color={typeof color === "string" ? color : color?.[0]}
                  split={typeof color === "string" || color?.length === 1 ? undefined : color}
                />
              ) : (
                <Tile src={value.image} name={name} />
              )}
              {soldOut && <Line halo />}
            </span>
          )}
          {soldOut && drawn === "chip" && <Line halo={false} />}
          <BaseRadio.Indicator
            data-slot="variant-option-tick"
            className="pointer-events-none absolute -end-1.5 -top-1.5 z-2 flex size-4 [&_svg]:size-2.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background [print-color-adjust:exact] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-color-adjust-none"
          >
            <CheckIcon aria-hidden="true" strokeWidth={3} />
          </BaseRadio.Indicator>
        </BaseRadio.Root>
      </BaseField.Root>
    );
  },
);

export type VariantOptionValuesProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "onChange" | "defaultValue"
>;

/** The option's values, to choose one. Give it VariantOptionValue children to arrange them yourself. */
export const VariantOptionValues = forwardRef<HTMLDivElement, VariantOptionValuesProps>(
  function VariantOptionValues({ className, children, ...props }, forwardedRef) {
    const picker = need(useContext(PickerContext), "VariantOptionValues", "VariantPicker");
    const context = need(useContext(OptionContext), "VariantOptionValues", "VariantOption");
    const { option, look, maxVisible } = context;
    const { size, words, disabled } = picker;
    const title = titleOf(option);
    const chosen = picker.chosen[option.name] ?? null;
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);

    // What has shown because it was chosen stays, or it would vanish as soon as another one is.
    const [kept, setKept] = useState<readonly string[]>([]);
    if (chosen !== null && !kept.includes(chosen)) setKept([...kept, chosen]);
    const [open, setOpen] = useState(false);
    const isLate = ({ value }: OptionValue, index: number) =>
      index >= maxVisible && value !== chosen && !kept.includes(value);
    const late = open || children ? [] : option.values.filter(isLate);
    // A button in the place of one value saves nothing.
    const folded = late.length > 1;
    /** The first of those that the button has brought. */
    const next = useRef<string | undefined>(undefined);
    useEffect(() => {
      if (!open || next.current === undefined) return;
      const index = option.values.findIndex(({ value }) => value === next.current);
      next.current = undefined;
      const all = root.current?.querySelectorAll<HTMLElement>("[data-slot=variant-option-value]");
      all?.[index]?.focus();
    }, [open, option]);

    if (option.values.length < 2) return null;

    const invalid = (picker.invalid && chosen === null) || undefined;
    if (look === "select") {
      const items = option.values.map((value) => ({
        value: value.value as string | null,
        label: picker.fullName(option, value),
      }));
      return (
        <div
          {...props}
          ref={ref}
          data-slot="variant-option-values"
          className={cn("relative min-w-0", className)}
        >
          <BaseField.Root render={contentsOnly}>
            <Select<string | null>
              items={items}
              value={chosen}
              disabled={disabled}
              onValueChange={(value, details) => {
                if (value !== null) picker.choose(option, value, details);
              }}
            >
              <SelectTrigger
                data-slot="variant-option-select"
                size={size}
                aria-label={title}
                aria-invalid={invalid}
                className="w-full max-w-xs"
              >
                <SelectValue placeholder={words.choose} />
              </SelectTrigger>
              <SelectContent>
                {items.map(({ value, label }, index) => {
                  const own = option.values[index] as OptionValue;
                  return (
                    <SelectItem
                      key={value}
                      value={value}
                      className={
                        picker.stateOf(option, own) === "available"
                          ? undefined
                          : "text-muted-foreground"
                      }
                    >
                      {label}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </BaseField.Root>
        </div>
      );
    }
    return (
      <BaseField.Root render={contentsOnly}>
        <BaseRadioGroup<string | null>
          aria-label={title}
          aria-required={picker.required || undefined}
          aria-invalid={invalid}
          {...props}
          ref={ref}
          data-slot="variant-option-values"
          className={cn(
            // It holds the hidden inputs of its radio buttons.
            "relative flex min-w-0 flex-wrap items-center",
            look === "swatch"
              ? "gap-(--glowyx-variant-picker-gap,--spacing(1.5))"
              : "gap-(--glowyx-variant-picker-gap,--spacing(2))",
            "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed forced-colors:aria-invalid:outline-offset-4",
            className,
          )}
          disabled={disabled}
          value={chosen}
          onValueChange={(value, details) => {
            if (value !== null) picker.choose(option, value, details);
          }}
        >
          {children ??
            option.values.map(
              (value, index) =>
                !(folded && isLate(value, index)) && (
                  <VariantOptionValue key={value.value} value={value.value} />
                ),
            )}
          {folded && (
            <button
              type="button"
              data-slot="variant-option-more"
              aria-label={words.moreName(late.length, title)}
              aria-expanded={false}
              disabled={disabled}
              onClick={() => {
                next.current = late[0]?.value;
                setOpen(true);
              }}
              className={cn(
                "inline-flex cursor-(--glowyx-cursor-action,pointer) items-center justify-center border border-transparent bg-muted font-medium text-foreground tabular-nums hover:border-input",
                "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
                "disabled:pointer-events-none disabled:opacity-50 forced-colors:border-[ButtonBorder]",
                look === "picture" ? [pictureSizes[size], "text-sm"] : chipSizes[size],
                look === "swatch" ? "rounded-full" : chipCorners,
              )}
            >
              {/* Or a page from right to left writes "4+". */}
              <span dir="auto" data-slot="variant-option-more-text">
                {words.more(late.length)}
              </span>
            </button>
          )}
        </BaseRadioGroup>
      </BaseField.Root>
    );
  },
);
