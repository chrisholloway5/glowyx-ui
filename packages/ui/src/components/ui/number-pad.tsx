"use client";

import { cn } from "cn";
import { DeleteIcon } from "lucide-react";
import {
  type ClipboardEvent,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  asciiDigits,
  compareDecimals,
  decimalParts,
  formatDecimal,
  parseDecimal,
  roundDecimal,
} from "../../lib/decimal-text.js";
import { type MoneyAmount, minorDigits } from "../../lib/money.js";
import { Button } from "./button.js";
import { FormValue } from "./form-value.js";

type Mode = "amount" | "number" | "code";
type Size = "sm" | "md" | "lg";
type Variant = "plain" | "outline" | "soft";

export interface NumberPadLabels {
  /** The name of the pad, without a label of yours. Default "Amount", "Number" or "Code". */
  pad: (mode: Mode) => string;
  /** The name of the key with the arrow. Default "Delete". */
  delete: string;
  /** The name of the key that starts the cents. Default "Decimal point". */
  decimal: string;
  /** Said once nothing is left. Default "Empty". */
  empty: string;
  /** Said of a code, whose digits are never said. Default "3 of 4". */
  entered: (count: number, length: number) => string;
  /** Shown when a key would go above `max`. Default "At most €500.00". */
  max: (max: string) => string;
  /** Shown for one digit too many after the point. Default "No more than 2 digits after the point". */
  digits: (digits: number) => string;
  /** Shown for one digit too many in all. Default "No more than 12 digits". */
  maxLength: (maxLength: number) => string;
  /** Shown when what is pasted can't be read. Default "That isn't a number". */
  invalid: string;
}

const defaultLabels: NumberPadLabels = {
  pad: (mode) => ({ amount: "Amount", number: "Number", code: "Code" })[mode],
  delete: "Delete",
  decimal: "Decimal point",
  empty: "Empty",
  entered: (count, length) => `${count} of ${length}`,
  max: (max) => `At most ${max}`,
  digits: (digits) =>
    digits === 0
      ? "Whole numbers only"
      : `No more than ${digits} ${digits === 1 ? "digit" : "digits"} after the point`,
  maxLength: (maxLength) => `No more than ${maxLength} digits`,
  invalid: "That isn't a number",
};

export interface NumberPadChangeDetails {
  /** `"cancel"`: the finger went on to scroll the page, so its digit is taken back. */
  reason: "digit" | "decimal" | "delete" | "clear" | "preset" | "paste" | "cancel";
  event: Event;
}

export interface NumberPadPreset {
  value: MoneyAmount;
  /** Default: the value, written as the mode writes it. */
  label?: ReactNode | undefined;
}

export interface NumberPadOwnProps {
  /** What has been entered: "12.50", or the digits of a code. "" is nothing. Always a point, in every language. */
  value?: string | undefined;
  /** The same at the start, and after a form's reset. Default `""`. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: NumberPadChangeDetails) => void) | undefined;
  /** Called with a code once it has its `length`. */
  onValueComplete?: ((value: string, details: NumberPadChangeDetails) => void) | undefined;
  /** An amount of money, any number, or digits that are no number, such as a PIN. Default `"amount"`. */
  mode?: Mode | undefined;
  /**
   * With `"cents"` the digits come in from the end, as at a till: 1, 2 and 5 are 1.25. `"decimal"`
   * has a key for the decimal point. Default `"decimal"`.
   */
  entry?: "decimal" | "cents" | undefined;
  /** An ISO 4217 code such as "EUR", for `mode="amount"`. Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** How many digits may stand after the point. Default: the currency's, and `0` for a number. */
  digits?: number | undefined;
  /** How many digits a code has. Default `4`. */
  length?: number | undefined;
  /** The most. A digit that would go above it is refused, and the pad says why. */
  max?: MoneyAmount | undefined;
  /** The most digits a number may have in all. Default `12`. */
  maxLength?: number | undefined;
  /** 1 2 3 on top, or 7 8 9 as on a till and a keyboard. Default `"phone"`. */
  order?: "phone" | "till" | undefined;
  /**
   * A NumberPadKey for the lower left corner, such as 00 or a fingerprint. Where the decimal point is,
   * there is no room for it.
   */
  extraKey?: ReactNode | undefined;
  /** Values to take with one press, in a row above the keys. */
  presets?: readonly NumberPadPreset[] | undefined;
  /** No fill until a key is pressed, a line around each, or a soft fill. Default `"plain"`. */
  variant?: Variant | undefined;
  /** Keys that are 48, 60 or 72px high. Default `"md"`. */
  size?: Size | undefined;
  /** The digits on the keys, and how amounts are written. Default: the visitor's language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<NumberPadLabels> | undefined;
  /** The name in the form's data. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Keys in a layout of your own, in place of the twelve. They stand in three columns. */
  children?: ReactNode | undefined;
}

export type NumberPadProps = NumberPadOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof NumberPadOwnProps>;

/** The value, and whether a point has been pressed that no digit has followed yet. */
interface Entry {
  value: string;
  point: boolean;
}

type Press = "delete" | "decimal" | (string & {});

interface PadState {
  size: Size;
  variant: Variant;
  disabled: boolean;
  digitLabels: readonly string[];
  decimalSign: string;
  words: NumberPadLabels;
  point: boolean;
  press: (key: Press, event: Event, element: Element) => void;
  clear: (event: Event) => void;
  takeBack: (event: Event) => void;
}

const PadContext = createContext<PadState | null>(null);

/** How long Delete is held before it clears all, in milliseconds. */
const HOLD = 500;

const padClasses = {
  sm: "max-w-(--glowyx-number-pad-width,--spacing(56)) gap-(--glowyx-number-pad-gap,--spacing(2))",
  md: "max-w-(--glowyx-number-pad-width,--spacing(72)) gap-(--glowyx-number-pad-gap,--spacing(3))",
  lg: "max-w-(--glowyx-number-pad-width,--spacing(88)) gap-(--glowyx-number-pad-gap,--spacing(3))",
};
const keyClasses = {
  sm: "min-h-(--glowyx-number-pad-height,--spacing(12))",
  md: "min-h-(--glowyx-number-pad-height,--spacing(15))",
  lg: "min-h-(--glowyx-number-pad-height,--spacing(18))",
};
const variantClasses = {
  plain: "border-transparent",
  outline: "border-input bg-background group-data-invalid/number-pad:border-destructive",
  soft: "border-transparent bg-muted",
};

const arrows: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Moves the focus to the nearest key on that side, by where they stand: a layout may be one's own. */
function focusBeside(pad: Element, from: Element, [dx, dy]: readonly [number, number]) {
  const middle = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left + width / 2, top + height / 2] as const;
  };
  const [x, y] = middle(from);
  let nearest: HTMLElement | undefined;
  let least = Infinity;
  for (const key of pad.querySelectorAll<HTMLElement>("button:not(:disabled)")) {
    const [ownX, ownY] = middle(key);
    const along = (ownX - x) * dx + (ownY - y) * dy;
    const across = Math.abs((ownX - x) * dy + (ownY - y) * dx);
    // Up from 2 is a preset that stands a little aside, but not one at the far end before it.
    const away = along + 2 * across;
    if (along <= 1 || across > along * 2 || away >= least) continue;
    [nearest, least] = [key, away];
  }
  nearest?.focus();
}

/**
 * Safari gives a pressed button no focus, and the keyboard's digits would go nowhere after a press with
 * the mouse. Only when nothing within the page has taken the focus for itself.
 */
function focusPressed({ target, detail }: MouseEvent<HTMLElement>) {
  const key = (target as Element).closest<HTMLElement>("button:enabled");
  const active = key?.ownerDocument.activeElement;
  if (!key || detail === 0 || active === key || !active?.contains(key)) return;
  key.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
}

/**
 * Large number keys for an amount or a code. It draws keys only: show the value where you want it. The
 * keyboard's digits work while the focus is in it, and no keyboard of the phone's opens.
 */
export const NumberPad = forwardRef<HTMLDivElement, NumberPadProps>(function NumberPad(
  {
    value: valueProp,
    defaultValue = "",
    onValueChange,
    onValueComplete,
    mode = "amount",
    entry = "decimal",
    currency: ownCurrency,
    digits: ownDigits,
    length = 4,
    max,
    maxLength = 12,
    order = "phone",
    extraKey,
    presets,
    variant = "plain",
    size = "md",
    locale: ownLocale,
    labels,
    name,
    form,
    required,
    disabled,
    className,
    children,
    onKeyDown,
    onPaste,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const { key: resetKey, ref } = useFormReset(forwardedRef);
  const [value, setValue] = useResetValue(resetKey, valueProp, defaultValue);
  const money = useMoney({ currency: ownCurrency, locale: ownLocale }, "NumberPad");
  const { locale, currency } = money;
  const words = { ...defaultLabels, ...labels };
  const { announce, region } = useAnnounce();
  const reducedMotion = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  // Each belongs to the value it came up at: another one, also from outside, ends it.
  const [pointAt, setPointAt] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; at: string } | null>(null);
  /** What the last press did, for a finger that turns out to scroll. */
  const last = useRef<{ before: string; after: string; point: boolean } | null>(null);
  // Focusing a wrong pad goes to its first key, whichever that is.
  const firstKey = useMemo(
    () => ({
      get current() {
        return grid.current?.querySelector<HTMLElement>("button") ?? null;
      },
    }),
    [],
  );

  const point = pointAt === value;
  const shownNotice = notice?.at === value ? notice.text : null;
  // Without a currency it says so at once, and not at the first press.
  if (mode === "amount") money.format(0);
  const places =
    mode === "code"
      ? 0
      : (ownDigits ?? (mode === "number" ? 0 : currency ? minorDigits(currency) : 2));
  const cents = entry === "cents" && places > 0;

  const write = (decimal: string) => {
    if (mode === "code") return decimal;
    return mode === "amount"
      ? money.format(decimal, { digits: places })
      : formatDecimal(decimal, { locale });
  };

  /** "1.25" as "125", and back. */
  const centsOf = (decimal: string) =>
    decimalParts(decimal) ? roundDecimal(decimal, places).replace(".", "") : "";
  const fromCents = (units: string) => {
    const padded = units.replace(/^0+/, "").padStart(places + 1, "0");
    return /[1-9]/.test(padded) ? `${padded.slice(0, -places)}.${padded.slice(-places)}` : "";
  };

  /** The value with some digits put after it, or words on why that can't be. */
  const add = (from: Entry, typed: string): string | { refused: string } | null => {
    if (mode === "code")
      return from.value.length + typed.length > length ? null : from.value + typed;
    let next: string;
    if (cents) {
      next = fromCents(centsOf(from.value) + typed);
      if (!next) return "";
    } else {
      next = from.value + (from.point ? "." : "") + typed;
      next = next.replace(/^0+(?=\d)/, "");
      if ((decimalParts(next)?.fraction.length ?? 0) > places) {
        return { refused: words.digits(places) };
      }
    }
    return check(next);
  };

  const check = (next: string): string | { refused: string } => {
    if (max !== undefined && compareDecimals(next, String(max)) > 0) {
      return { refused: words.max(write(String(max))) };
    }
    if (next.replace(/^0\.0*|\./g, "").length > maxLength) {
      return { refused: words.maxLength(maxLength) };
    }
    return next;
  };

  const change = (next: string, reason: NumberPadChangeDetails["reason"], event: Event) => {
    last.current = { before: value, after: next, point };
    setPointAt(null);
    setNotice(null);
    if (next === value) return;
    setValue(next);
    onValueChange?.(next, { reason, event });
    announce(
      mode === "code"
        ? words.entered(next.length, length)
        : next === ""
          ? words.empty
          : write(next),
    );
    if (mode !== "code" || next.length !== length) return;
    last.current = null;
    onValueComplete?.(next, { reason, event });
  };

  const refuse = (text: string, element: Element | null | undefined) => {
    last.current = null;
    setNotice({ text, at: value });
    announce(text);
    if (reducedMotion) return;
    const steps = [0, -4, 4, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    element?.animate?.(steps, { duration: 250, easing: "ease-out" });
  };

  const take = (
    next: string | { refused: string } | null,
    reason: NumberPadChangeDetails["reason"],
    event: Event,
    element?: Element | null,
  ) => {
    if (next === null) last.current = null;
    else if (typeof next === "string") change(next, reason, event);
    else refuse(next.refused, element);
  };

  const removeOne = (event: Event) => {
    // A point that waits for its digit goes first. It is no part of the value.
    if (point) {
      last.current = { before: value, after: value, point };
      setPointAt(null);
      return;
    }
    const next = cents
      ? fromCents(centsOf(value).slice(0, -1))
      : value.slice(0, -1).replace(/\.$/, "");
    change(next, "delete", event);
  };

  const press = (key: Press, event: Event, element?: Element | null) => {
    last.current = null;
    if (key === "delete") {
      removeOne(event);
    } else if (key === "decimal") {
      if (cents || mode === "code" || value.includes(".") || point) return;
      if (places === 0) {
        refuse(words.digits(0), element);
        return;
      }
      const from = value || "0";
      change(from, "decimal", event);
      setPointAt(from);
    } else {
      take(add({ value, point }, key), "digit", event, element);
    }
  };

  const clear = (event: Event) => {
    change("", "clear", event);
    last.current = null;
  };

  const takeBack = (event: Event) => {
    const step = last.current;
    if (step && step.after === value) {
      change(step.before, "cancel", event);
      setPointAt(step.point ? step.before : null);
    }
    last.current = null;
  };

  const paste = (event: ClipboardEvent<HTMLDivElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented) return;
    const text = event.clipboardData.getData("text/plain");
    if (!text.trim()) return;
    event.preventDefault();
    let next: string | { refused: string };
    if (mode === "code") {
      const code = asciiDigits(text).replace(/[\s\p{Pd}]/gu, "");
      next = /^\d+$/.test(code) && code.length <= length ? code : { refused: words.invalid };
    } else {
      const read = parseDecimal(text, locale);
      const parts = read === null || read.startsWith("-") ? null : decimalParts(read);
      if (!read || !parts) next = { refused: words.invalid };
      else if (parts.fraction.length > places && Number(parts.fraction.slice(places)) > 0) {
        next = { refused: words.digits(places) };
      } else
        next = check(cents || parts.fraction.length > places ? roundDecimal(read, places) : read);
    }
    take(next, "paste", event.nativeEvent, grid.current);
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>, isDisabled: boolean) => {
    onKeyDown?.(event);
    const { key, nativeEvent, currentTarget } = event;
    if (event.defaultPrevented || nativeEvent.isComposing || isDisabled) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = arrows[key];
    const digit = asciiDigits(key);
    if (arrow) {
      const from = (event.target as Element).closest("button");
      if (from) focusBeside(currentTarget, from, arrow);
    } else if (/^\d$/.test(digit)) {
      press(digit, nativeEvent, grid.current);
    } else if (/^(?:[.,٫]|Decimal|Separator)$/.test(key)) {
      press("decimal", nativeEvent, grid.current);
    } else if (key === "Backspace" || key === "Delete") {
      removeOne(nativeEvent);
    } else if (key === "Escape" && value) {
      clear(nativeEvent);
      // With something to clear it is no word to the dialog around it.
      event.stopPropagation();
    } else {
      return;
    }
    event.preventDefault();
  };

  const digitLabels = useMemo(() => {
    const format = new Intl.NumberFormat(locale, { useGrouping: false });
    return Array.from({ length: 10 }, (_, digit) => format.format(digit));
  }, [locale]);
  const decimalSign = useMemo(
    () =>
      new Intl.NumberFormat(locale).formatToParts(1.5).find(({ type }) => type === "decimal")
        ?.value ?? ".",
    [locale],
  );

  const rows = order === "till" ? ["789", "456", "123"] : ["123", "456", "789"];
  const hasPoint = places > 0 && !cents;

  return (
    <div
      ref={ref}
      data-slot="number-pad"
      data-variant={variant}
      data-size={size}
      data-mode={mode}
      className={cn("relative flex w-full flex-col", padClasses[size], className)}
      {...props}
    >
      <FormValue
        value={value}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        focusRef={firstKey}
      >
        {(field) => {
          const labelledBy = ariaLabelledBy ?? field["aria-labelledby"];
          const describedBy = [
            ariaDescribedBy,
            field["aria-describedby"],
            shownNotice && `${id}-notice`,
          ].filter(Boolean);
          const state: PadState = {
            ...{ size, variant, digitLabels, decimalSign, words, point, press, clear, takeBack },
            disabled: field.disabled,
          };
          return (
            <PadContext.Provider value={state}>
              {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own */}
              <div
                role="group"
                aria-label={labelledBy ? undefined : (ariaLabel ?? words.pad(mode))}
                aria-labelledby={labelledBy}
                aria-describedby={describedBy.join(" ") || undefined}
                data-slot="number-pad-control"
                data-invalid={field.invalid ? "" : undefined}
                data-disabled={field.disabled ? "" : undefined}
                className="group/number-pad flex flex-col gap-[inherit]"
                onFocus={field.onFocus}
                onBlur={field.onBlur}
                onClick={focusPressed}
                onKeyDown={(event) => handleKey(event, field.disabled)}
                onPaste={field.disabled ? undefined : paste}
              >
                {presets && presets.length > 0 && (
                  <div data-slot="number-pad-presets" className="flex flex-wrap gap-2">
                    {presets.map((preset) => (
                      <Button
                        key={String(preset.value)}
                        variant="outline"
                        disabled={field.disabled}
                        className="min-w-0 flex-auto px-3 tabular-nums"
                        onClick={({ nativeEvent, currentTarget }) => {
                          const written = String(preset.value);
                          const exact = decimalParts(written) && cents;
                          const next = exact ? roundDecimal(written, places) : written;
                          take(
                            mode === "code" ? next : check(next),
                            "preset",
                            nativeEvent,
                            currentTarget,
                          );
                        }}
                      >
                        {preset.label ?? write(String(preset.value))}
                      </Button>
                    ))}
                  </div>
                )}
                <div
                  ref={grid}
                  // Phones and tills have the 1 at the left in every language.
                  dir="ltr"
                  data-slot="number-pad-keys"
                  className="grid grid-cols-3 gap-[inherit]"
                >
                  {children ?? (
                    <>
                      {[...rows.join("")].map((digit) => (
                        <NumberPadKey key={digit} value={digit} />
                      ))}
                      {hasPoint ? <NumberPadKey value="decimal" /> : extraKey}
                      <NumberPadKey value="0" className="col-start-2" />
                      <NumberPadKey value="delete" />
                    </>
                  )}
                </div>
              </div>
            </PadContext.Provider>
          );
        }}
      </FormValue>
      {mode !== "code" && (
        // Its line is always there, or what stands below the pad would move under the thumb.
        <p
          id={`${id}-notice`}
          data-slot="number-pad-notice"
          className="m-0 min-h-4 text-center text-muted-foreground text-xs"
        >
          {shownNotice}
        </p>
      )}
      {region}
    </div>
  );
});

export interface NumberPadKeyOwnProps {
  /**
   * What the key types: one digit or several, such as "00". `"decimal"` is the decimal point and
   * `"delete"` takes one digit off. Without it the key does what your `onClick` says.
   */
  value?: "decimal" | "delete" | (string & {}) | undefined;
  /** What stands on it. Default: the digits, the decimal sign or an arrow. */
  children?: ReactNode | undefined;
}

export type NumberPadKeyProps = NumberPadKeyOwnProps & Omit<PartProps<"button">, "value">;

/** One key, for `extraKey` or a layout of your own in a NumberPad. */
export const NumberPadKey = forwardRef<HTMLButtonElement, NumberPadKeyProps>(function NumberPadKey(
  { value, children, disabled: ownDisabled, onClick, ...props },
  ref,
) {
  const pad = useContext(PadContext);
  if (!pad) throw new Error("Glowyx UI: NumberPadKey has to be inside a NumberPad.");
  const { size, variant, words, point } = pad;
  const press = useStableCallback(pad.press);
  const clear = useStableCallback(pad.clear);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The press has done its work already, so the click at its end does nothing. */
  const pressed = useRef(false);
  const stop = () => clearTimeout(timer.current);
  const isDelete = value === "delete";
  const isDecimal = value === "decimal";
  const disabled = pad.disabled || ownDisabled;
  // Also when it is taken out of use under the finger, which would clear it all the same.
  // biome-ignore lint/correctness/useExhaustiveDependencies: disabled says when
  useEffect(() => () => clearTimeout(timer.current), [disabled]);
  const digits = value?.replace(/\d/g, (digit) => pad.digitLabels[Number(digit)] ?? digit);
  const shown = isDelete ? <DeleteIcon aria-hidden="true" /> : isDecimal ? pad.decimalSign : digits;

  return usePart(
    "button",
    "number-pad-key",
    cn(
      "relative box-border inline-flex min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center rounded-(--glowyx-number-pad-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border p-0 font-medium text-2xl text-foreground tabular-nums",
      // Two quick taps are two digits, and no zoom. A long press opens no menu.
      "touch-manipulation [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]",
      // At once when it is pressed, and slowly back.
      "transition-[background-color,box-shadow] duration-150 active:duration-0 motion-reduce:transition-none",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      "not-disabled:hover:bg-[--theme(--color-foreground/6%)] not-disabled:active:bg-[--theme(--color-foreground/16%)] data-pending:bg-primary/15",
      "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
      "forced-colors:not-disabled:active:bg-[Highlight] forced-colors:data-pending:border-[Highlight]",
      "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6",
      isDecimal && "text-3xl",
      keyClasses[size],
      variantClasses[variant],
    ),
    {
      "aria-label": isDelete ? words.delete : isDecimal ? words.decimal : undefined,
      ...props,
      type: "button",
      disabled,
      children: children ?? shown,
      suppressHydrationWarning: children === undefined || props.suppressHydrationWarning,
      onClick(event) {
        onClick?.(event);
        const done = pressed.current && event.detail !== 0;
        pressed.current = false;
        // The keys and a screen reader press without a pointer.
        if (value && !done && !event.defaultPrevented) {
          press(value, event.nativeEvent, event.currentTarget);
        }
      },
      onPointerDown(event) {
        props.onPointerDown?.(event);
        pressed.current = false;
        if (!value || event.button !== 0 || event.defaultPrevented) return;
        // Now, and not at the click: with two thumbs the next key is down before this one is up.
        pressed.current = true;
        const { nativeEvent } = event;
        press(value, nativeEvent, event.currentTarget);
        stop();
        if (isDelete) timer.current = setTimeout(() => clear(nativeEvent), HOLD);
      },
      onPointerUp(event) {
        props.onPointerUp?.(event);
        stop();
      },
      onPointerLeave(event) {
        props.onPointerLeave?.(event);
        stop();
      },
      onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
        props.onPointerCancel?.(event);
        stop();
        // The finger went on to scroll the page.
        if (pressed.current) pad.takeBack(event.nativeEvent);
        pressed.current = false;
      },
      onContextMenu(event) {
        props.onContextMenu?.(event);
        // What a long press on a phone would open.
        if (pressed.current) event.preventDefault();
      },
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-key": value,
      "data-pending": isDecimal && point ? "" : undefined,
    },
  );
});
