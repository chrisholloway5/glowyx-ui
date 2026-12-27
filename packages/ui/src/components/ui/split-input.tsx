"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import { LockIcon, LockOpenIcon } from "lucide-react";
import {
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { colorOf, seriesColor } from "../../lib/chart-utils.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { fieldVariants } from "../../lib/field-variants.js";
import {
  moveInSplit,
  placesFor,
  type SplitLine,
  settleSplit,
  shareEvenly,
  splitEvenly,
} from "../../lib/split-input-math.js";
import { Button } from "./button.js";
import { Slider } from "./slider.js";
import { Toggle } from "./toggle.js";

/**
 * Shares a total without losing any of it. This file is a client module, so a server component imports
 * it from `lib/split-input-math` instead.
 */
export { splitEvenly };

export interface SplitInputItem {
  /** The key in the value, and the end of the name in the form's data. */
  value: string;
  label: string;
  /** A hint under the label, read after it. */
  description?: string | undefined;
  /** Default `0`. */
  min?: number | undefined;
  /** Default: the total. */
  max?: number | undefined;
  /** Whether it is locked at the start. With `"linked"` people can unlock it, with `"free"` it stays as it is. */
  locked?: boolean | undefined;
  /** Its colour in the bar. Default: the chart colours in turn. */
  color?: string | undefined;
}

export interface SplitInputLabels {
  /** Default "20% left". */
  left: (amount: string) => string;
  /** Default "5% over". */
  over: (amount: string) => string;
  /** What stands there when it adds up. Default "Nothing left". */
  complete: string;
  /** The button that fills the empty lines. Default "Share the rest". */
  share: string;
  /** Default "80% of 100%". */
  sum: (sum: string, total: string) => string;
  /** What stands before the total with `"linked"`. Default "Total". */
  total: string;
  /** The error when it doesn't add up. Default "This has to add up to 100%. It is 80% now." */
  mismatch: (sum: string, total: string) => string;
  /** The name of a lock. Default "Keep Design at 20%". */
  lock: (label: string, amount: string) => string;
  /** What a screen reader says after the first change with `"linked"`. Default "The other lines changed too". */
  othersChanged: string;
}

const defaultLabels: SplitInputLabels = {
  left: (amount) => `${amount} left`,
  over: (amount) => `${amount} over`,
  complete: "Nothing left",
  share: "Share the rest",
  sum: (sum, total) => `${sum} of ${total}`,
  total: "Total",
  mismatch: (sum, total) => `This has to add up to ${total}. It is ${sum} now.`,
  lock: (label, amount) => `Keep ${label} at ${amount}`,
  othersChanged: "The other lines changed too",
};

/** What each line has, by its `value`. A line that is empty isn't in it. */
export type SplitInputValue = Readonly<Record<string, number>>;

export interface SplitInputChangeDetails {
  /** What changed it: a typed number, a slider, or the button that shares the rest. */
  reason: "input" | "slider" | "share";
  /** The `value` of the line that was changed, or null for the button. */
  item: string | null;
  event: Event;
}

export interface SplitInputOwnProps {
  /** The lines, up to about twelve. */
  items: readonly SplitInputItem[];
  /** What each line has. */
  value?: SplitInputValue | undefined;
  /** What each line has at the start, and after a form's reset. Default: nothing, or even parts with `"linked"`. */
  defaultValue?: SplitInputValue | undefined;
  /** Runs with each new value, many times in a drag. */
  onValueChange?: ((value: SplitInputValue, details: SplitInputChangeDetails) => void) | undefined;
  /** Runs once at the end of a drag, after each key, and when a typed number is finished. */
  onValueCommitted?:
    | ((value: SplitInputValue, details: SplitInputChangeDetails) => void)
    | undefined;
  /** What all lines are together. With `0` there is nothing to share, and it is disabled. Default `100`. */
  total?: number | undefined;
  /** What each line is a multiple of, such as `0.01` for money. Default `1`. */
  step?: number | undefined;
  /** How the numbers are written. Default: as percent when the total is 100, else plain. */
  format?: Intl.NumberFormatOptions | undefined;
  /**
   * `"free"` lets the lines be anything and checks the sum when the form is sent. `"linked"` takes from
   * the others what one line gets, so that the sum always holds. Default `"free"`.
   */
  mode?: "free" | "linked" | undefined;
  /** What each line has. Default `"both"`. */
  control?: "field" | "slider" | "both" | undefined;
  /** The bar with all shares. Default `true`. */
  showBar?: boolean | undefined;
  /** Whether something may be left with `"free"`. Too much is never right. Default `false`. */
  allowRest?: boolean | undefined;
  /** Runs with the `value` of every locked line after a lock was pressed. */
  onLockedChange?: ((locked: string[]) => void) | undefined;
  /** The height of the fields: 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<SplitInputLabels> | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * The name in the form's data: each line is sent as `budget.design`. With only the name of a Field
   * around it, the lines are sent under that one, in their order.
   */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Refuses to be left empty. What is filled in has to add up without it too. */
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Can be read and is sent, but not changed. */
  readOnly?: boolean | undefined;
}

export type SplitInputProps = SplitInputOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof SplitInputOwnProps | "children">;

type Amounts = readonly (number | null)[];

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const add = (amounts: Amounts) => amounts.reduce<number>((all, amount) => all + (amount ?? 0), 0);

const lineClasses = {
  // The slider stands below while there is no room for it between the two.
  slider: "grid-cols-[minmax(0,1fr)_auto] @md/split:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]",
  field: "grid-cols-[minmax(0,1fr)_auto]",
};
/** A slider that shows a value nobody can change now, which isn't the same as one out of use. */
const stillSlider =
  "data-disabled:opacity-100 [&_[data-slot=slider-range]]:bg-muted-foreground [&_[data-slot=slider-thumb]]:border-muted-foreground";

/**
 * Shares a total between several lines. It is a group of fields and sliders: name it with a FieldLabel
 * or an `aria-label`. `className`, `ref` and the rest of the props go to the group.
 */
export const SplitInput = forwardRef<HTMLDivElement, SplitInputProps>(function SplitInput(
  {
    items,
    value,
    defaultValue = {},
    onValueChange,
    onValueCommitted,
    total: wholeTotal = 100,
    step: givenStep = 1,
    format = wholeTotal === 100 ? { style: "unit", unit: "percent" } : undefined,
    mode = "free",
    control = "both",
    showBar = true,
    allowRest = false,
    onLockedChange,
    size = "md",
    labels,
    locale: ownLocale,
    name,
    form,
    required = false,
    disabled,
    readOnly = false,
    className,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const { key, ref } = useFormReset(forwardedRef);
  const [held, setHeld] = useResetValue(key, value, defaultValue, same);
  const [locked, setLocked] = useResetValue<readonly string[]>(
    key,
    undefined,
    items.flatMap((item) => (item.locked ? [item.value] : [])),
    same,
  );
  const locale = useFormatLocale(ownLocale);
  const variant = useContext(FieldVariantContext);
  const { announce, region } = useAnnounce({ delay: 1000 });
  const firstSlider = useRef<HTMLInputElement>(null);
  /** The button that shares the rest stays while it has the focus, though there is nothing left. */
  const [keepsShare, setKeepsShare] = useState(false);
  /** Whether it was said that the others change too. Once for each visit is enough. */
  const told = useRef(false);

  const words = { ...defaultLabels, ...labels };
  const linked = mode === "linked";
  const hasSlider = control !== "field";
  const hasField = control !== "slider";

  // All sums are in whole numbers: cents, for a step of 0.01.
  const wantedStep = givenStep > 0 ? givenStep : 1;
  const places = placesFor([
    wantedStep,
    wholeTotal,
    ...items.flatMap(({ min = 0, max = 0 }) => [min, max]),
  ]);
  const unit = 10 ** places;
  const whole = (number: number) => Math.round(number * unit);
  const step = Math.max(whole(wantedStep), 1);
  const total = wholeTotal > 0 ? whole(wholeTotal) : 0;

  const linesOf = (amounts: Amounts): SplitLine[] =>
    items.map((item, i) => {
      const min = Math.max(whole(item.min ?? 0), 0);
      const max = Math.max(item.max === undefined ? total : whole(item.max), min);
      return { value: amounts[i] ?? 0, min, max, locked: locked.includes(item.value) };
    });

  const given = items.map((item) => {
    const amount = held[item.value];
    return typeof amount === "number" && Number.isFinite(amount) ? whole(amount) : null;
  });
  const isEmpty = given.every((amount) => amount === null);
  const lines = linesOf(given);
  /** One line has all of it, so there is nothing to choose. */
  const alone = items.length === 1 && (linked || !allowRest);
  const settled = linked
    ? isEmpty
      ? shareEvenly(lines, total, step)
      : settleSplit(lines, total, step)
    : given;
  const amounts: Amounts = alone ? [total] : settled;
  const unanswered = amounts.every((amount) => amount === null);

  const numbers: Intl.NumberFormatOptions = {
    // A currency knows its own places.
    ...(format?.style !== "currency" && { maximumFractionDigits: places }),
    ...format,
  };
  const write = (amount: number) => new Intl.NumberFormat(locale, numbers).format(amount / unit);
  const statusOf = (left: number) => {
    if (left === 0) return words.complete;
    return left > 0 ? words.left(write(left)) : words.over(write(-left));
  };

  const sum = add(amounts);
  const rest = total - sum;
  const isWrong = !unanswered && !linked && !alone && (rest < 0 || (rest > 0 && !allowRest));

  const { rootProps, partProps, inputProps, invalid, ...group } = useFieldGroup({
    // An empty line is none once the form is sent. If all of them are empty, that is no answer.
    value: amounts.map((amount) => (unanswered ? null : String((amount ?? 0) / unit))),
    name: name === undefined ? undefined : items.map((item) => `${name}.${item.value}`),
    required: required && "any",
    disabled: disabled || total === 0,
    readOnly,
    message: isWrong ? words.mismatch(write(sum), write(total)) : undefined,
    form,
    focusRef: hasField ? undefined : firstSlider,
  });

  // Two events can come before a render, so what was asked for last is kept here.
  const latest = useRef(amounts);
  useIsomorphicLayoutEffect(() => {
    latest.current = amounts;
  });
  /**
   * Where the lines stood when somebody began to change this one. What the others give is always taken
   * from there, or a slider that goes to its end and back would leave them all alike.
   */
  const going = useRef<{
    index: number;
    locked: readonly string[];
    from: SplitLine[];
    result: Amounts;
  } | null>(null);

  const recordOf = (all: Amounts): SplitInputValue =>
    Object.fromEntries(
      items.flatMap((item, i) => {
        const amount = all[i] ?? null;
        return amount === null ? [] : [[item.value, amount / unit]];
      }),
    );
  const put = (next: Amounts, details: SplitInputChangeDetails) => {
    if (same(next, latest.current)) return;
    latest.current = next;
    const record = recordOf(next);
    setHeld(record);
    onValueChange?.(record, details);
    if (!linked) announce(statusOf(total - add(next)));
    else if (!told.current) announce(words.othersChanged);
    told.current = true;
  };
  const commit = (details: SplitInputChangeDetails) =>
    onValueCommitted?.(recordOf(latest.current), details);

  /** `typing` is a number that isn't finished, such as the 1 of 15 in a line that has at least 10. */
  const change = (
    index: number,
    wanted: number | null,
    details: SplitInputChangeDetails,
    typing = false,
  ) => {
    const now = latest.current;
    const line = linesOf(now)[index];
    if (!line) return;
    const replace = (amount: number | null) =>
      now.map((each, i) => (i === index ? amount : each)) as Amounts;
    if (wanted === null) {
      if (!linked) put(replace(null), details);
      return;
    }
    const amount = Math.round(whole(wanted) / step) * step;
    if (typing && amount < line.min) return;
    if (!linked) {
      put(replace(Math.min(Math.max(amount, line.min), line.max)), details);
      return;
    }
    const last = going.current;
    const goesOn = last?.index === index && last.locked === locked && same(last.result, now);
    const from = goesOn ? last.from : linesOf(now);
    const result = moveInSplit(from, index, amount, step);
    going.current = { index, locked, from, result };
    put(result, details);
  };

  const empty = lines.flatMap((line, i) => (amounts[i] === null && !line.locked ? [i] : []));
  const canShare = !linked && !readOnly && rest > 0 && empty.length > 0;
  const share = (event: Event) => {
    const details = { reason: "share", item: null, event } as const;
    const parts = shareEvenly(
      empty.map((i) => lines[i] as SplitLine),
      rest,
      step,
    );
    put(
      amounts.map((amount, i) => (empty.includes(i) ? (parts[empty.indexOf(i)] ?? 0) : amount)),
      details,
    );
    commit(details);
  };

  const isStill = (line: SplitLine) => readOnly || alone || line.locked;
  /** A slider with no way to go. The field beside it can still be filled in. */
  const isStuck = (line: SplitLine) => isStill(line) || line.max <= line.min;
  const firstFree = lines.findIndex((line) => !isStuck(line));
  const widest = Math.max(...[total, ...lines.map(({ max }) => max)].map((n) => write(n).length));
  const hasLocks = linked ? !readOnly && !alone : locked.length > 0;
  const tooMuch = !linked && rest < 0;
  const describedBy = [ariaDescribedBy, rootProps["aria-describedby"], !linked && `${id}-status`]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={ref}
      data-slot="split-input"
      data-mode={mode}
      data-size={size}
      {...mergeProps<"div">(
        rootProps,
        {
          onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
            if (!currentTarget.contains(relatedTarget)) told.current = false;
          },
        },
        props,
      )}
      aria-describedby={describedBy || undefined}
      aria-disabled={group.disabled || undefined}
      className={cn(
        "@container/split relative flex w-full min-w-0 flex-col gap-3 text-foreground text-sm",
        // It dims as a whole, so its parts don't dim themselves again.
        "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 data-disabled:[&_[data-slot]]:opacity-100",
        "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
        className,
      )}
    >
      {showBar && (
        <div
          aria-hidden="true"
          data-slot="split-input-bar"
          className="mt-1 flex h-1.5 gap-0.5 overflow-hidden rounded-(--glowyx-radius-control,calc(var(--radius)*4)) [print-color-adjust:exact]"
        >
          {items.map((item, i) =>
            amounts[i] ? (
              <span
                key={item.value}
                data-slot="split-input-share"
                className="bg-(--chart-color) forced-colors:bg-[CanvasText] forced-colors:in-data-disabled:bg-[GrayText]"
                style={{ ...colorOf(seriesColor(item.color, i)), flex: `${amounts[i]} 0 0` }}
              />
            ) : null,
          )}
          {(rest > 0 || total === 0) && (
            <span
              data-slot="split-input-rest"
              className="bg-muted forced-colors:border forced-colors:border-[GrayText]"
              style={{ flex: `${rest || 1} 0 0` }}
            />
          )}
        </div>
      )}
      <div
        data-slot="split-input-lines"
        className={cn(
          "flex flex-col",
          hasSlider ? "gap-4 @md/split:gap-2" : "gap-2",
          size === "sm" && (hasSlider ? "gap-3 @md/split:gap-1.5" : "gap-1.5"),
        )}
      >
        {items.map((item, i) => {
          const line = lines[i] as SplitLine;
          const amount = amounts[i] ?? null;
          const still = isStill(line);
          const lineId = `${id}-${i}`;
          const names = {
            "aria-labelledby": `${lineId}-label`,
            "aria-describedby": item.description ? `${lineId}-description` : undefined,
          };
          const detailsOf = (reason: "input" | "slider", event: Event) => ({
            reason,
            item: item.value,
            event,
          });
          return (
            <div
              key={item.value}
              data-slot="split-input-line"
              data-locked={line.locked ? "" : undefined}
              className={cn(
                "grid items-center gap-x-4 gap-y-1",
                lineClasses[hasSlider ? "slider" : "field"],
              )}
            >
              <div data-slot="split-input-name" className="flex min-w-0 items-baseline gap-2">
                {showBar && (
                  <span
                    aria-hidden="true"
                    data-slot="split-input-dot"
                    className="size-2 shrink-0 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:hidden"
                    style={colorOf(seriesColor(item.color, i))}
                  />
                )}
                <div data-slot="split-input-words" className="min-w-0 wrap-anywhere">
                  <label
                    id={`${lineId}-label`}
                    htmlFor={hasField ? lineId : undefined}
                    data-slot="split-input-label"
                    className="block font-medium leading-snug"
                  >
                    {item.label}
                  </label>
                  {item.description && (
                    <span
                      id={`${lineId}-description`}
                      data-slot="split-input-description"
                      className="block text-muted-foreground text-xs"
                    >
                      {item.description}
                    </span>
                  )}
                </div>
              </div>
              {/* The Field around it all belongs to the group. Without one of its own, each control would take
                  its label and its name. */}
              {hasSlider && (
                <BaseField.Root render={contentsOnly}>
                  <Slider
                    {...names}
                    value={(amount ?? 0) / unit}
                    min={line.min / unit}
                    // A slider wants some way to go, also where there is none.
                    max={Math.max(line.max, line.min + 1) / unit}
                    step={step / unit}
                    largeStep={(step * 10) / unit}
                    // In words: "35 percent".
                    format={
                      numbers.style === "unit" ? { ...numbers, unitDisplay: "long" } : numbers
                    }
                    locale={locale}
                    inputRef={i === firstFree ? firstSlider : undefined}
                    disabled={group.disabled || isStuck(line)}
                    onValueChange={(next, { event }) => change(i, next, detailsOf("slider", event))}
                    onValueCommitted={(_, { event }) => commit(detailsOf("slider", event))}
                    className={cn(
                      "col-span-full row-start-2 @md/split:col-span-1 @md/split:col-start-2 @md/split:row-start-1",
                      isStuck(line) && !group.disabled && stillSlider,
                    )}
                  />
                </BaseField.Root>
              )}
              <div data-slot="split-input-end" className="flex items-center justify-end gap-1">
                {hasField ? (
                  <BaseField.Root render={contentsOnly}>
                    <BaseNumberField.Root
                      id={lineId}
                      value={amount === null ? null : amount / unit}
                      step={step / unit}
                      smallStep={step / unit}
                      largeStep={(step * 10) / unit}
                      format={numbers}
                      locale={locale}
                      disabled={group.disabled}
                      readOnly={still}
                      onValueChange={(next, { reason, event }) =>
                        change(
                          i,
                          next,
                          detailsOf("input", event),
                          reason === "input-change" || reason === "input-paste",
                        )
                      }
                      onValueCommitted={(_, { event }) => commit(detailsOf("input", event))}
                      render={contentsOnly}
                    >
                      <BaseNumberField.Input
                        data-slot="split-input-field"
                        {...partProps}
                        {...names}
                        readOnly={still}
                        inputMode={
                          places > 0 || format?.style === "currency" ? "decimal" : "numeric"
                        }
                        className={cn(
                          fieldClasses.box,
                          fieldClasses.states,
                          fieldClasses.typing,
                          fieldClasses.height[size],
                          fieldClasses.text[size],
                          fieldVariants[variant],
                          // The sum is what is wrong. A red glow around each line would be a row of alarms.
                          "text-end tabular-nums aria-invalid:not-focus-visible:ring-0",
                          size === "sm" ? "px-2" : "px-2.5",
                        )}
                        style={{ width: `calc(${widest + 1}ch + 1.5rem)` }}
                      />
                    </BaseNumberField.Root>
                  </BaseField.Root>
                ) : (
                  <span
                    // The slider says it.
                    aria-hidden="true"
                    data-slot="split-input-amount"
                    className="text-end tabular-nums"
                    style={{ minWidth: `${widest}ch` }}
                    suppressHydrationWarning
                  >
                    {write(amount ?? 0)}
                  </span>
                )}
                {hasLocks &&
                  (linked ? (
                    <Toggle
                      size="icon-sm"
                      aria-label={words.lock(item.label, write(amount ?? 0))}
                      pressed={line.locked}
                      onPressedChange={(pressed) => {
                        const next = items.flatMap(({ value: each }) =>
                          (each === item.value ? pressed : locked.includes(each)) ? [each] : [],
                        );
                        setLocked(next);
                        onLockedChange?.(next);
                      }}
                      disabled={group.disabled}
                      className="border-transparent text-muted-foreground data-pressed:border-transparent data-pressed:text-primary"
                      suppressHydrationWarning
                    >
                      {line.locked ? (
                        <LockIcon aria-hidden="true" />
                      ) : (
                        <LockOpenIcon aria-hidden="true" />
                      )}
                    </Toggle>
                  ) : (
                    <span
                      aria-hidden="true"
                      data-slot="split-input-locked"
                      className="flex w-6 justify-center text-muted-foreground [&_svg]:size-4"
                    >
                      {line.locked && <LockIcon />}
                    </span>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
      <div
        data-slot="split-input-summary"
        className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-border border-t pt-2"
      >
        <span
          id={`${id}-status`}
          data-slot="split-input-status"
          className={cn(
            "text-muted-foreground tabular-nums",
            (tooMuch || (invalid && isWrong)) && "text-destructive",
          )}
          suppressHydrationWarning
        >
          {linked ? words.total : statusOf(rest)}
        </span>
        {(canShare || keepsShare) && (
          <Button
            variant="link"
            size="sm"
            data-slot="split-input-distribute"
            disabled={!canShare || group.disabled}
            focusableWhenDisabled={!group.disabled}
            className="-my-1 me-auto px-2"
            onClick={(event) => {
              setKeepsShare(event.currentTarget.matches(":focus"));
              share(event.nativeEvent);
            }}
            onBlur={() => setKeepsShare(false)}
          >
            {words.share}
          </Button>
        )}
        <span
          data-slot="split-input-sum"
          className={cn("ms-auto font-medium tabular-nums", tooMuch && "text-destructive")}
          suppressHydrationWarning
        >
          {linked ? write(sum) : words.sum(write(sum), write(total))}
        </span>
      </div>
      <FieldGroupInput {...inputProps} />
      {region}
    </div>
  );
});
