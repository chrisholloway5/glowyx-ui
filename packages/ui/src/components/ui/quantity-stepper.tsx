"use client";

import { cn } from "cn";
import { MinusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  forwardRef,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useEarlyText } from "../../hooks/use-early-text.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { parseDecimal } from "../../lib/decimal-text.js";
import { FormValue } from "./form-value.js";

export interface QuantityStepperLabels {
  /** The name of the control. Default "Quantity, Linen shirt". */
  quantity: (itemName: string | undefined) => string;
  /** Default "Increase quantity of Linen shirt". */
  increase: (itemName: string | undefined) => string;
  /** Default "Decrease quantity of Linen shirt". */
  decrease: (itemName: string | undefined) => string;
  /** The bin. Default "Remove Linen shirt". */
  remove: (itemName: string | undefined) => string;
  /** The button at 0 with `collapsed="zero"`. Default "Add Linen shirt". */
  add: (itemName: string | undefined) => string;
  /** Shown when more is asked for than `max`. Default "Only 6 available". */
  max: (max: string) => string;
  /** Shown when less is asked for than `min`. Default "At least 6". */
  min: (min: string) => string;
  /** What a screen reader reads after a press. Default "Linen shirt: 3", or "Quantity: 3". */
  changed: (quantity: string, itemName: string | undefined) => string;
}

const defaultLabels: QuantityStepperLabels = {
  quantity: (item) => (item ? `Quantity, ${item}` : "Quantity"),
  increase: (item) => (item ? `Increase quantity of ${item}` : "Increase quantity"),
  decrease: (item) => (item ? `Decrease quantity of ${item}` : "Decrease quantity"),
  remove: (item) => (item ? `Remove ${item}` : "Remove"),
  add: (item) => (item ? `Add ${item}` : "Add"),
  max: (max) => `Only ${max} available`,
  min: (min) => `At least ${min}`,
  changed: (quantity, item) => `${item ?? "Quantity"}: ${quantity}`,
};

export interface QuantityStepperChangeDetails {
  /** What changed it: plus, minus, the keyboard's numbers, or taking it out with `collapsed="zero"`. */
  reason: "increment" | "decrement" | "input" | "remove";
  event: Event;
}

export interface QuantityStepperOwnProps {
  /** The quantity. */
  value?: number | undefined;
  /** The quantity at the start, and after a form's reset. Default: the least, or 0 with `collapsed="zero"`. */
  defaultValue?: number | undefined;
  /** Runs with a new quantity: after each press, and once a typed number is finished. */
  onValueChange?: ((value: number, details: QuantityStepperChangeDetails) => void) | undefined;
  /** The least. Default: one `step`. */
  min?: number | undefined;
  /** The most, such as what is in stock. */
  max?: number | undefined;
  /** What a press adds. Every quantity is a multiple of it, such as 6 for goods by the box. Default `1`. */
  step?: number | undefined;
  /** Turns the minus into a bin at the least quantity, which calls this instead of `onValueChange`. */
  onRemove?: (() => void) | undefined;
  /** With `"zero"` it is one round Add button at 0, and opens on a press. Default `"never"`. */
  collapsed?: "never" | "zero" | undefined;
  /** Shows that the quantity is being saved. Nothing is locked. Default `false`. */
  pending?: boolean | undefined;
  /** Whether the number can be typed. Default `true`. */
  editable?: boolean | undefined;
  /**
   * What stands behind the number: a unit by its name in Intl, such as `"kilogram"`, or a function
   * that gives the word for a quantity.
   */
  unit?: string | ((quantity: number) => string) | undefined;
  /** What it is the quantity of. It goes into every name: "Remove Linen shirt". */
  itemName?: string | undefined;
  /** The height: 32, 40 or 44px, as a Button's. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** A line around it, a soft fill, or neither until it is used. Default `"outline"`. */
  variant?: "outline" | "soft" | "ghost" | undefined;
  /** Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The words, for another language. */
  labels?: Partial<QuantityStepperLabels> | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The name in the form's data. The number is sent with a point in every language. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  disabled?: boolean | undefined;
  /** Shows the number alone. It can be focused, and is sent. */
  readOnly?: boolean | undefined;
}

export type QuantityStepperProps = QuantityStepperOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof QuantityStepperOwnProps | "children">;

const variantClasses = {
  outline: "border-input bg-background shadow-xs",
  soft: "border-transparent bg-muted",
  ghost: "border-transparent focus-within:border-input hover:border-input",
};
const across = {
  horizontal: {
    sm: "h-(--glowyx-control-sm,--spacing(8))",
    md: "h-(--glowyx-control-md,--spacing(10))",
    lg: "h-(--glowyx-control-lg,--spacing(11))",
  },
  vertical: { sm: "min-w-8", md: "min-w-10", lg: "min-w-11" },
};
// 3px clear of the edge on each side: 24, 32 and 36px.
const buttonSize = { sm: "size-6", md: "size-8", lg: "size-9" };
const numberHeight = { sm: "h-6", md: "h-(--glowyx-control-sm,--spacing(8))", lg: "h-9" };
// iOS zooms into a field whose text is under 16px.
const textSize = {
  sm: "text-[1rem] sm:text-[0.8125rem] pointer-coarse:text-[1rem]",
  md: "text-[1rem] sm:text-sm pointer-coarse:text-[1rem]",
  lg: "text-base",
};

/** How long a button is held before it repeats, and how often it then does, in milliseconds. */
const HOLD = 400;
const REPEAT = 80;

const placesOf = (value: number) => /\.(\d+)$/.exec(String(value))?.[1]?.length ?? 0;

interface StepButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  onStep: (event: Event) => void;
  /** Runs again and again while the button is held, until it says false. */
  onHold: (event: Event) => boolean;
  blocked: boolean;
}

/** A click is one step, so that a finger that scrolls the page takes none. Holding it takes more. */
const StepButton = forwardRef<HTMLButtonElement, StepButtonProps>(function StepButton(
  { onStep, onHold, blocked, className, ...props },
  ref,
) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  // The newest one, since a new number has been drawn between two ticks.
  const tick = useStableCallback(onHold);

  const stop = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = (event: ReactPointerEvent) => {
    held.current = false;
    stop();
    if (event.button !== 0) return;
    const { nativeEvent } = event;
    const run = () => {
      if (!tick(nativeEvent)) return;
      // Only now: where holding does nothing, as on the bin, a slow press is still a press.
      held.current = true;
      timer.current = setTimeout(run, REPEAT);
    };
    timer.current = setTimeout(run, HOLD);
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-disabled={blocked || undefined}
      className={cn(
        "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) touch-manipulation select-none items-center justify-center rounded-(--glowyx-quantity-stepper-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border-0 bg-transparent p-0 text-muted-foreground [-webkit-touch-callout:none]",
        "transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-hidden motion-reduce:transition-none",
        "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
        "not-aria-disabled:not-disabled:active:inset-shadow-[0_0_0_999px_--theme(--color-foreground/10%)] not-aria-disabled:not-disabled:hover:bg-[--theme(--color-foreground/8%)] not-aria-disabled:not-disabled:hover:text-foreground",
        "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:aria-disabled:text-[GrayText]",
        "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        // Only the icon is dimmed: the button keeps the focus at the most, and its ring has to be seen.
        blocked && "[&_svg]:opacity-50 forced-colors:[&_svg]:opacity-100",
        className,
      )}
      {...props}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => {
        // What a long press on a phone would open.
        if (held.current) event.preventDefault();
      }}
      onClick={(event) => {
        // The end of a hold isn't one more step. A press with the keyboard has no `detail`.
        if (held.current && event.detail !== 0) return;
        onStep(event.nativeEvent);
      }}
    />
  );
});

/**
 * Changes how many of something are wanted. A typed number counts once it is finished, so an emptied
 * field never means none. `className`, `ref` and the rest of the props go to the element around it,
 * `aria-label`, `aria-labelledby` and `aria-describedby` to the control.
 */
export const QuantityStepper = forwardRef<HTMLDivElement, QuantityStepperProps>(
  function QuantityStepper(
    {
      value,
      defaultValue,
      onValueChange,
      min,
      max,
      step: givenStep = 1,
      onRemove,
      collapsed = "never",
      pending = false,
      editable = true,
      unit,
      itemName,
      size = "md",
      variant = "outline",
      orientation = "horizontal",
      labels,
      locale: ownLocale,
      name,
      form,
      disabled,
      readOnly = false,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    forwardedRef,
  ) {
    const collapses = collapsed === "zero";
    const step = givenStep > 0 ? givenStep : 1;
    const places = placesOf(step);
    /** So many steps, without what 0.1 + 0.2 leaves behind. */
    const times = (count: number) => Number((count * step).toFixed(places));
    // A little is taken off first, since 0.3 / 0.1 is 2.9999999999999996.
    const up = (quantity: number) => times(Math.ceil(quantity / step - 1e-9));
    const down = (quantity: number) => times(Math.floor(quantity / step + 1e-9));
    const low = Math.max(up(min ?? step), collapses ? step : Number.NEGATIVE_INFINITY);
    const high = max === undefined ? Number.POSITIVE_INFINITY : Math.max(down(max), low);

    const id = useId();
    const { key, ref } = useFormReset(forwardedRef);
    const [current, setCurrent] = useResetValue(key, value, defaultValue ?? (collapses ? 0 : low));
    const [typed, setTyped] = useState<string | null>(null);
    const [focused, setFocused] = useState(false);
    // The line below, and the quantity it was said at: another one ends it.
    const [notice, setNotice] = useState<{ text: string; at: number } | null>(null);
    // Set by a press on Add, so that a page that loads with a quantity doesn't open it before one's eyes.
    const [opens, setOpens] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const plus = useRef<HTMLButtonElement>(null);
    const freshFocus = useRef(false);
    const { announce, region } = useAnnounce();
    const saving = useSteadyPending(pending);
    const locale = useFormatLocale(ownLocale);
    const words = { ...defaultLabels, ...labels };

    const vertical = orientation === "vertical";
    const isCollapsed = collapses && current <= 0;
    const removable = collapses || onRemove !== undefined;
    const atLow = current <= low;
    /** There is less in stock than the least, so nothing can be added. */
    const scarce = max !== undefined && max < low;
    const atHigh = scarce || current >= high;

    const writeNumber = (quantity: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: Math.max(places, 3),
        ...options,
      }).format(quantity);
    const write = (quantity: number, options?: Intl.NumberFormatOptions) => {
      if (typeof unit === "string") {
        try {
          return writeNumber(quantity, { style: "unit", unit, ...options });
        } catch {
          // A word that Intl doesn't know as a unit.
        }
      }
      const number = writeNumber(quantity, options);
      const word = typeof unit === "function" ? unit(quantity) : unit;
      return word ? `${number}\u00a0${word}` : number;
    };
    const text = typed ?? (focused ? writeNumber(current, { useGrouping: false }) : write(current));
    // As wide as the widest up to 99, so that the buttons stay under the finger.
    const width = Math.max(
      2,
      text.length,
      ...[current, low, low + step, Math.min(down(99), high)].map(
        (quantity) => write(quantity, { minimumFractionDigits: places }).length,
      ),
    );

    const say = (notice: string, at: number) => {
      setNotice({ text: notice, at });
      announce(notice);
    };
    const sayMax = (at: number) => say(words.max(write(max ?? high)), at);
    const sayMin = (at: number) => say(words.min(write(low)), at);

    const change = (next: number, reason: QuantityStepperChangeDetails["reason"], event: Event) => {
      setTyped(null);
      if (next === current) return;
      setCurrent(next);
      onValueChange?.(next, { reason, event });
      if (reason !== "input") announce(words.changed(write(next), itemName));
    };

    const remove = (event: Event) => {
      setTyped(null);
      if (collapses) {
        change(0, "remove", event);
        // The bin goes, and what has the focus with it. Whoever left the field is elsewhere already.
        if (event.type !== "focusout") plus.current?.focus();
      }
      onRemove?.();
    };

    /** What is typed, as a number, or null when nothing is or it can't be read. */
    const readTyped = (text = typed) => {
      if (text === null) return null;
      // The unit may be typed too: "1,5 kg". It is tried from its first letter only, not from each.
      const number = unit ? text.replace(/(?<![\p{L}\s])[\p{L}\s]+$/u, "") : text;
      const read = parseDecimal(number, locale);
      return read === null ? null : Number(read);
    };

    /** Takes a number that is finished. It says whether it is the one that was typed. */
    const finish = (event: Event, text = typed): boolean => {
      const wanted = readTyped(text);
      setTyped(null);
      if (wanted === null) return text === null;
      if (wanted <= 0 && low > 0 && removable) {
        remove(event);
        return false;
      }
      const next = Math.min(Math.max(up(wanted), low), high);
      change(next, "input", event);
      if (up(wanted) > high) sayMax(next);
      else if (wanted < low) sayMin(next);
      return next === wanted;
    };

    useEarlyText(input, (field) => {
      if (field.matches(":focus")) {
        setFocused(true);
        setTyped(field.value);
      } else {
        finish(new Event("focusout"), field.value);
      }
    });

    /** One or more steps up or down, or a word on why not. It says whether there was room for it. */
    const move = (steps: number, event: Event): boolean => {
      const from = readTyped() ?? current;
      const next =
        steps > 0
          ? Math.min(down(from) + steps * step, high)
          : Math.max(Math.min(up(from) + steps * step, high), low);
      if (steps > 0 ? from < high && !scarce : from > low) {
        change(times(Math.round(next / step)), steps > 0 ? "increment" : "decrement", event);
        return true;
      }
      if (typed !== null) finish(event);
      else if (steps > 0) sayMax(current);
      else if (!removable) sayMin(current);
      return false;
    };

    const increase = (event: Event) => {
      if (isCollapsed && !scarce) {
        setOpens(true);
        change(low, "increment", event);
      } else {
        move(1, event);
      }
    };
    const decrease = (event: Event) => {
      if (atLow && removable) remove(event);
      else move(-1, event);
    };

    const shownNotice = notice?.at === current && !isCollapsed ? notice.text : null;

    return (
      <div
        ref={ref}
        data-slot="quantity-stepper"
        data-variant={variant}
        data-size={size}
        data-orientation={orientation}
        className={cn(
          "relative inline-flex w-fit flex-col gap-1 align-middle",
          // By the input that a form reads, which a native `<fieldset disabled>` disables too.
          "has-[input:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[input:disabled]:opacity-50 forced-colors:has-[input:disabled]:text-[GrayText] forced-colors:has-[input:disabled]:opacity-100",
          className,
        )}
        {...props}
      >
        <FormValue
          value={String(current)}
          name={name}
          form={form}
          disabled={disabled}
          readOnly={readOnly}
          focusRef={editable && !isCollapsed ? input : plus}
        >
          {(field) => {
            const labelledBy = ariaLabelledBy ?? field["aria-labelledby"];
            const naming = labelledBy
              ? { "aria-labelledby": labelledBy }
              : { "aria-label": ariaLabel ?? words.quantity(itemName) };
            const describedBy =
              [ariaDescribedBy, field["aria-describedby"], shownNotice && `${id}-notice`]
                .filter(Boolean)
                .join(" ") || undefined;
            const showsBin = atLow && removable;

            const minus = (
              <StepButton
                key="minus"
                data-slot={showsBin ? "quantity-stepper-remove" : "quantity-stepper-decrement"}
                aria-label={showsBin ? words.remove(itemName) : words.decrease(itemName)}
                disabled={field.disabled}
                blocked={atLow && !showsBin}
                onStep={decrease}
                // Held down it stops at the least: only a press of its own takes the goods out.
                onHold={(event) => move(-1, event)}
                className={cn(
                  buttonSize[size],
                  showsBin &&
                    "not-aria-disabled:not-disabled:hover:bg-[--theme(--color-destructive/10%)] not-aria-disabled:not-disabled:hover:text-destructive focus-visible:text-destructive focus-visible:ring-destructive",
                )}
              >
                {showsBin ? <Trash2Icon aria-hidden="true" /> : <MinusIcon aria-hidden="true" />}
              </StepButton>
            );
            const numberClasses = cn(
              "m-0 box-border min-w-0 rounded-(--glowyx-quantity-stepper-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border-0 bg-transparent px-1 py-0 text-center font-medium text-inherit tabular-nums",
              vertical ? "h-7" : numberHeight[size],
              textSize[size],
            );
            const numberStyle = { width: `max(1.75rem, calc(${width}ch + 0.5rem))` };
            const number = (
              <span
                key="number"
                data-slot="quantity-stepper-number"
                className="relative inline-flex"
              >
                {editable ? (
                  <input
                    ref={input}
                    id={field.id}
                    type="text"
                    // On a page from right to left "0.5 kg" would be drawn as "kg 0.5".
                    dir="auto"
                    inputMode={places ? "decimal" : "numeric"}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={12}
                    data-slot="quantity-stepper-input"
                    {...naming}
                    aria-describedby={describedBy}
                    aria-invalid={field["aria-invalid"]}
                    disabled={field.disabled}
                    readOnly={readOnly}
                    value={text}
                    suppressHydrationWarning
                    style={numberStyle}
                    className={cn(
                      numberClasses,
                      "transition-shadow duration-150 selection:bg-primary selection:text-primary-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:cursor-(--glowyx-cursor-disabled,not-allowed) motion-reduce:transition-none",
                      field.invalid && "focus-visible:ring-destructive",
                    )}
                    onChange={(event) => setTyped(event.currentTarget.value)}
                    onFocus={() => {
                      setFocused(true);
                      freshFocus.current = true;
                    }}
                    onClick={({ currentTarget }) => {
                      // Whoever goes there wants another number. Not on focus, since the browser
                      // sets the caret after it.
                      if (
                        freshFocus.current &&
                        currentTarget.selectionStart === currentTarget.selectionEnd
                      ) {
                        currentTarget.select();
                      }
                      freshFocus.current = false;
                    }}
                    onBlur={(event) => {
                      setFocused(false);
                      finish(event.nativeEvent);
                    }}
                    onKeyDown={(event) => {
                      const { key, shiftKey, nativeEvent } = event;
                      if (nativeEvent.isComposing || readOnly || event.ctrlKey || event.metaKey) {
                        return;
                      }
                      if (key === "Enter") {
                        // It also submits a form, but not with a number that nobody has seen.
                        if (!finish(nativeEvent)) event.preventDefault();
                        return;
                      }
                      const steps = { ArrowUp: 1, ArrowDown: -1 }[key];
                      if (steps) {
                        move(shiftKey ? steps * 10 : steps, nativeEvent);
                      } else if (key === "Home") {
                        change(low, "decrement", nativeEvent);
                      } else if (key === "End" && max !== undefined) {
                        change(high, "increment", nativeEvent);
                      } else {
                        return;
                      }
                      event.preventDefault();
                    }}
                  />
                ) : (
                  <span
                    data-slot="quantity-stepper-value"
                    dir="auto"
                    style={numberStyle}
                    className={cn(
                      numberClasses,
                      "inline-flex items-center justify-center whitespace-nowrap",
                    )}
                    suppressHydrationWarning
                  >
                    {text}
                  </span>
                )}
                {saving && (
                  <span
                    aria-hidden="true"
                    data-slot="quantity-stepper-pending"
                    className="pointer-events-none absolute inset-0 animate-pulse rounded-(--glowyx-quantity-stepper-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border-2 border-primary/70 motion-reduce:animate-none"
                  />
                )}
              </span>
            );
            // One button at 0 and above it, so that a press on Add keeps the focus.
            const increment = (
              <StepButton
                key="plus"
                ref={plus}
                data-slot={isCollapsed ? "quantity-stepper-add" : "quantity-stepper-increment"}
                aria-label={isCollapsed ? words.add(itemName) : words.increase(itemName)}
                aria-describedby={atHigh ? `${id}-max` : undefined}
                disabled={field.disabled}
                blocked={atHigh}
                onStep={increase}
                onHold={(event) => !isCollapsed && move(1, event)}
                className={buttonSize[size]}
              >
                <PlusIcon aria-hidden="true" />
              </StepButton>
            );
            const rest = readOnly ? [number] : vertical ? [number, minus] : [minus, number];

            return (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own.
              <div
                role="group"
                {...naming}
                aria-describedby={describedBy}
                aria-busy={pending || undefined}
                data-slot="quantity-stepper-control"
                data-invalid={field.invalid ? "" : undefined}
                onFocus={field.onFocus}
                onBlur={field.onBlur}
                className={cn(
                  "box-border inline-flex w-fit items-center rounded-(--glowyx-quantity-stepper-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border text-foreground transition-[border-color] duration-150 motion-reduce:transition-none",
                  vertical ? "flex-col py-[3px]" : "px-[3px]",
                  across[orientation][size],
                  variantClasses[variant],
                  readOnly && "bg-muted",
                  "data-invalid:border-destructive forced-colors:data-invalid:border-dashed",
                )}
              >
                {vertical && !readOnly && increment}
                {!isCollapsed && (
                  <span
                    data-slot="quantity-stepper-rest"
                    className={cn(
                      // In a narrow box it would shrink below its number, which then lies over the plus.
                      vertical ? "contents" : "grid h-full shrink-0 grid-cols-[1fr]",
                      !vertical &&
                        opens &&
                        "starting:grid-cols-[0fr] transition-[grid-template-columns] duration-150 ease-out motion-reduce:transition-none",
                    )}
                  >
                    <span
                      data-slot="quantity-stepper-parts"
                      className={cn(
                        vertical ? "contents" : "flex h-full min-w-0 items-center",
                        // Cut off only while it widens, or the ring of a focused button would be too.
                        !vertical &&
                          opens &&
                          "starting:overflow-hidden overflow-visible transition-[overflow] [transition-behavior:allow-discrete] [transition-timing-function:step-end] duration-150 motion-reduce:transition-none",
                      )}
                    >
                      {rest}
                    </span>
                  </span>
                )}
                {!vertical && !readOnly && increment}
              </div>
            );
          }}
        </FormValue>
        {atHigh && (
          <span hidden id={`${id}-max`} suppressHydrationWarning>
            {words.max(write(max ?? high))}
          </span>
        )}
        {shownNotice && (
          // No wider than the control, which may stand in a narrow column.
          <span
            id={`${id}-notice`}
            data-slot="quantity-stepper-notice"
            className={cn(
              "text-center text-muted-foreground text-xs",
              vertical ? "w-max max-w-24" : "w-0 min-w-full",
            )}
          >
            {shownNotice}
          </span>
        )}
        {region}
      </div>
    );
  },
);
