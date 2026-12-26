"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { formatDecimal, parseDecimal, roundDecimal } from "../../lib/decimal-text.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import {
  convertUnit,
  formatUnit,
  type UnitDefinition,
  unitDigits,
  unitLabel,
} from "../../lib/unit-data.js";
import { FormValue } from "./form-value.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupInputProps,
  InputGroupText,
} from "./input-group.js";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select.js";

export interface UnitInputValue {
  /** `null` while nothing is there, or nothing that can be read. */
  amount: number | null;
  /** The `value` of one of the units. */
  unit: string;
}

/** What changed the amount or the unit, and the event it came from. */
export interface UnitInputChangeDetails {
  reason: "input-change" | "unit-change" | "keyboard" | "increment-press" | "decrement-press";
  event: Event;
}

/** The words that the field says. */
export interface UnitInputLabels {
  /** The name of the list of units. Default "Unit". */
  unit: string;
  /** The name of the plus button. Default "Increase". */
  increase: string;
  /** The name of the minus button. Default "Decrease". */
  decrease: string;
  /** The message under `min`, in the unit shown. Default `(limit) => "Enter at least 1 kg."`. */
  min: (limit: string) => string;
  /** The message over `max`, in the unit shown. Default `(limit) => "Enter at most 30 kg."`. */
  max: (limit: string) => string;
  /** The message for a text that is no amount. Default `(example) => "Enter a number, such as 5 kg."`. */
  unreadable: (example: string) => string;
}

export interface UnitInputOwnProps {
  /** The units to choose from, such as `unitSets.mass`. One alone stands there as text. */
  units: readonly UnitDefinition[];
  /** The amount and its unit, when you keep them yourself. */
  value?: UnitInputValue | undefined;
  /** What stands there at the start, and after a reset of the form. Default: nothing, in the first unit. */
  defaultValue?: UnitInputValue | undefined;
  /** Runs when the amount or the unit changes. */
  onValueChange?: ((value: UnitInputValue, details: UnitInputChangeDetails) => void) | undefined;
  /**
   * What another unit does with the amount: `"convert"` turns 1 kg into 1000 g, `"keep"` makes 1 g of
   * it. Default `"convert"`.
   */
  unitChange?: "convert" | "keep" | undefined;
  /** The least, in the first unit. In the others it is converted. */
  min?: number | undefined;
  /** The most, in the first unit. In the others it is converted. */
  max?: number | undefined;
  /** What an arrow key adds: a number, or one for each unit, as in `{ kg: 0.5, g: 100 }`. Default `1`. */
  step?: number | Readonly<Record<string, number>> | undefined;
  /** The most digits after the point. Default: as many as people type, and the unit's own for what is converted. */
  decimals?: number | undefined;
  /** Shows a minus and a plus button. Default `false`. */
  steppers?: boolean | undefined;
  /** The names of the amount and the unit in the form's data. The name of a Field around it is the amount's. */
  names?: readonly [amount: string, unit: string] | undefined;
  /** The language of the numbers and the units. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, for another language. */
  labels?: Partial<UnitInputLabels> | undefined;
  /** Styles the frame. */
  className?: string | undefined;
}

/** Every attribute of an input but `type` and `name`. */
export type UnitInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | "name" | "role" | keyof UnitInputOwnProps
> &
  UnitInputOwnProps;

const defaultLabels: UnitInputLabels = {
  unit: "Unit",
  increase: "Increase",
  decrease: "Decrease",
  min: (limit) => `Enter at least ${limit}.`,
  max: (limit) => `Enter at most ${limit}.`,
  unreadable: (example) => `Enter a number, such as ${example}.`,
};

const same = (a: UnitInputValue, b: UnitInputValue) => a.amount === b.amount && a.unit === b.unit;

/** A number as text with a point, and never "1e-7". What 0.1 + 0.2 leaves behind goes. */
const plain = (amount: number) => {
  const text = String(Number(amount.toPrecision(12)));
  if (!text.includes("e")) return text;
  return Number(text).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
};
const placesOf = (amount: number) => plain(amount).split(".")[1]?.length ?? 0;

const fold = (text: string) =>
  text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim().replace(/\.$/, "");

/** All that people may write for a unit, in their language and in English. */
function namesOf(unit: UnitDefinition, locale: Intl.LocalesArgument): string[] {
  const names = [unit.value, unit.short, ...(unit.aliases ?? [])];
  for (const language of [locale, "en"]) {
    for (const count of [1, 2, 5]) names.push(unitLabel(unit, count, language));
    names.push(unitLabel(unit, 2, language, "short"));
  }
  return names.flatMap((name) => {
    if (!name) return [];
    const folded = fold(name);
    // "5 kgs", but "5 ms" are no meters.
    return /^[a-z]+[a-rt-z]$/.test(folded) ? [folded, `${folded}s`] : [folded];
  });
}

/** Reads "2.5", "2.5 lb" or "180cm". `null` when it is something else. */
function readAmount(
  text: string,
  units: readonly UnitDefinition[],
  locale: Intl.LocalesArgument,
): { amount: number; unit?: string } | null {
  const typed = fold(text);
  // "5 usd" and "$5" are numbers too, and no lengths.
  const alone = /[\p{L}\p{Sc}]/u.test(typed) ? null : parseDecimal(typed, locale);
  if (alone !== null) return { amount: Number(alone) };
  const names = units.flatMap(({ value }, i) =>
    namesOf(units[i] as UnitDefinition, locale).map((name) => ({ name, value })),
  );
  // "180cm" ends in m too.
  names.sort((a, b) => b.name.length - a.name.length);
  for (const { name, value } of names) {
    if (!typed.endsWith(name)) continue;
    const number = parseDecimal(typed.slice(0, -name.length), locale);
    if (number !== null) return { amount: Number(number), unit: value };
  }
  return null;
}

/**
 * An amount with its unit, which people choose from a list or type: "2.5 lb". `className` styles the
 * frame; `ref` and every other prop go to the input.
 */
export const UnitInput = forwardRef<HTMLInputElement, UnitInputProps>(function UnitInput(
  {
    units,
    value: valueProp,
    defaultValue,
    onValueChange,
    unitChange = "convert",
    min,
    max,
    step = 1,
    decimals,
    steppers = false,
    names,
    locale: ownLocale,
    size,
    variant,
    labels,
    className,
    form,
    required,
    disabled: ownDisabled,
    readOnly = false,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": ownInvalid,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const id = useId();
  const locale = useFormatLocale(ownLocale);
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLInputElement>();
  const ref = useMergedRefs(input, resetRef, forwardedRef);
  const { announce, region } = useAnnounce();

  const first: UnitDefinition = units[0] ?? { value: "" };
  const [current, setCurrent] = useResetValue(
    key,
    valueProp,
    defaultValue ?? { amount: null, unit: first.value },
    same,
  );
  const { amount } = current;
  const find = (name: string) => units.find(({ value }) => value === name);
  const known = find(current.unit);
  const unit = known ?? { value: current.unit };

  /** The text as somebody writes it, and the value it belongs to: any other ends it. */
  const [typed, setTyped] = useState<{
    text: string;
    of: UnitInputValue;
    key: number;
    unreadable: boolean;
    /** Whether the unit was typed too. */
    withUnit: boolean;
  } | null>(null);
  const draft = typed && typed.key === key && same(typed.of, current) ? typed : null;
  /** What was there before units were changed, so that 5 ft are 5 ft again and not 4.99. */
  const [source, setSource] = useState<{ from: UnitInputValue; to: UnitInputValue } | null>(null);

  const update = (
    next: UnitInputValue,
    reason: UnitInputChangeDetails["reason"],
    event: Event,
  ): void => {
    if (same(next, current)) return;
    setCurrent(next);
    onValueChange?.(next, { reason, event });
  };

  const round = (number: number, digits: number) => Number(roundDecimal(plain(number), digits));
  const convert = (number: number, from: UnitDefinition, to: UnitDefinition) => {
    if (from.value === to.value) return number;
    const converted = convertUnit(number, from, to);
    return round(converted, decimals ?? unitDigits(converted, to));
  };
  // Rounded as the amounts are, or the most would be too much once it is converted.
  const limitOf = (limit: number | undefined) =>
    limit === undefined || !known ? limit : convert(limit, first, known);
  const least = limitOf(min);
  const most = limitOf(max);

  const write = (number: number) =>
    formatDecimal(plain(number), { locale, useGrouping: false }) || String(number);
  /** By itself, in the list, a unit stands for many. */
  const name = (style: "long" | "short", of: UnitDefinition = unit, count = amount ?? 100) =>
    unitLabel(of, count, locale, style);

  const problemOf = () => {
    if (draft?.unreadable) return words.unreadable(formatUnit(5, unit, locale));
    if (amount === null) return "";
    if (least !== undefined && amount < least) return words.min(formatUnit(least, unit, locale));
    if (most !== undefined && amount > most) return words.max(formatUnit(most, unit, locale));
    return "";
  };
  const problem = problemOf();
  // The browser and the Field check the input that FormValue puts right behind the frame.
  const given = useRef("");
  const report = (message: string) => {
    const checked = frame.current?.nextElementSibling as HTMLInputElement | null | undefined;
    // A Field puts the messages of its own `validate` there as well. An input that is disabled or
    // read-only has a message and doesn't say so.
    const said = checked?.validationMessage;
    if (message || !said || said === given.current) checked?.setCustomValidity(message);
    given.current = message;
  };
  useEffect(() => {
    if (problem !== given.current) report(problem);
  });

  const type = (text: string, event: Event, isComposing: boolean) => {
    // Nobody is wrong while they are still writing. The effect above says it again for a submit, but
    // only after the Field has looked.
    if (given.current) report("");
    const read = text.trim() && !isComposing ? readAmount(text, units, locale) : null;
    const unreadable = read === null && text.trim() !== "";
    // On the way to "180cm" stands "180c": the 180 stays until the text is finished.
    const next = unreadable
      ? current
      : { amount: read?.amount ?? null, unit: read?.unit ?? current.unit };
    setTyped({ text, of: next, key, unreadable, withUnit: read?.unit !== undefined });
    setSource(null);
    update(next, "input-change", event);
  };

  /** Takes what is typed as finished. */
  const finish = (event: Event) => {
    if (!draft) return;
    if (draft.unreadable) {
      const next = { ...current, amount: null };
      setTyped({ ...draft, of: next });
      update(next, "input-change", event);
      return;
    }
    const next =
      amount === null || decimals === undefined
        ? current
        : { ...current, amount: round(amount, decimals) };
    setTyped(null);
    update(next, "input-change", event);
    if (draft.withUnit && next.amount !== null) {
      announce(formatUnit(next.amount, unit, locale, "long"));
    }
  };

  const move = (steps: number, reason: UnitInputChangeDetails["reason"], event: Event) => {
    const size = typeof step === "number" ? step : (step[unit.value] ?? 1);
    const from = amount ?? 0;
    const digits = Math.max(placesOf(from), placesOf(size));
    let next = Number((from + steps * size).toFixed(digits));
    if (most !== undefined) next = Math.min(next, most);
    if (least !== undefined) next = Math.max(next, least);
    if (given.current) report("");
    setTyped(null);
    setSource(null);
    update({ ...current, amount: next }, reason, event);
    // The keys leave the focus in the number, which is read then.
    if (reason !== "keyboard" && next !== amount) {
      announce(formatUnit(next, unit, locale, "long"));
    }
  };

  const changeUnit = (value: string, event: Event) => {
    const target = find(value);
    if (!target) return;
    const from = source && same(source.to, current) ? source.from : current;
    const origin = find(from.unit);
    const converts = unitChange === "convert" && from.amount !== null && origin !== undefined;
    const next = {
      amount: converts ? convert(from.amount as number, origin, target) : amount,
      unit: value,
    };
    setSource(converts ? { from, to: next } : null);
    setTyped(draft?.unreadable ? { ...draft, of: next } : null);
    update(next, "unit-change", event);
    if (converts) announce(formatUnit(next.amount as number, target, locale, "long"));
  };

  // A keyboard of digits alone has no minus on an iPhone.
  const goesBelowZero =
    least === undefined ? units.some(({ offset = 0 }) => offset !== 0) : least < 0;
  const chooses = units.length > 1;

  return (
    <FormValue
      value={draft?.unreadable ? draft.text : amount === null ? null : plain(amount)}
      name={names?.[0]}
      form={form}
      required={required}
      disabled={ownDisabled}
      readOnly={readOnly}
      focusRef={input}
    >
      {({
        disabled,
        invalid,
        onFocus,
        onBlur,
        "aria-describedby": fieldText,
        "aria-labelledby": fieldLabel,
        ...field
      }) => {
        const naming = {
          "aria-label": ariaLabel,
          "aria-labelledby": ariaLabelledBy ?? (ariaLabel ? undefined : fieldLabel),
        };
        return (
          <InputGroup
            ref={frame}
            // A Field of its own, or this input would be the control of the one around it, which gets
            // the amount from FormValue.
            render={<BaseField.Root />}
            data-slot="unit-input"
            {...(chooses && { role: "group", ...naming })}
            size={size}
            variant={variant}
            disabled={disabled}
            readOnly={readOnly}
            className={cn("flex-nowrap", className)}
            onFocus={onFocus}
            onBlur={(event: FocusEvent<HTMLElement>) => {
              // The list of units belongs to the field.
              if (!popup.current?.contains(event.relatedTarget)) onBlur(event);
            }}
          >
            <InputGroupInput
              autoComplete="off"
              inputMode={goesBelowZero ? "text" : "decimal"}
              {...field}
              {...naming}
              {...(mergeProps<"input">(
                {
                  onBlur: (event) => finish(event.nativeEvent),
                  onCompositionEnd: (event) =>
                    type(event.currentTarget.value, event.nativeEvent, false),
                  onKeyDown: (event) => {
                    const { key: pressed, shiftKey, nativeEvent } = event;
                    // Safari ends a composed word before it sends the key that ended it, which only 229 tells.
                    if (nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
                    if (event.altKey || event.ctrlKey || event.metaKey) return;
                    if (pressed === "Enter") finish(nativeEvent);
                    const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[pressed];
                    if (!steps || readOnly) return;
                    event.preventDefault();
                    move(shiftKey ? Math.sign(steps) * 10 : steps, "keyboard", nativeEvent);
                  },
                },
                props as object,
              ) as InputGroupInputProps)}
              ref={ref}
              data-slot="unit-input-amount"
              type="text"
              role="spinbutton"
              aria-valuenow={amount ?? undefined}
              aria-valuemin={least}
              aria-valuemax={most}
              className="min-w-12 flex-1 tabular-nums"
              aria-describedby={[`${id}-unit`, fieldText, describedBy].filter(Boolean).join(" ")}
              aria-invalid={invalid || ownInvalid}
              value={draft?.text ?? (amount === null ? "" : write(amount))}
              onValueChange={(text, { event }) =>
                type(text, event, (event as InputEvent).isComposing === true)
              }
            />
            {steppers && !readOnly && (
              <InputGroupAddon
                align="end"
                data-slot="unit-input-steppers"
                className="me-0 gap-0.5 pe-0"
              >
                {([-1, 1] as const).map((way) => (
                  <InputGroupButton
                    key={way}
                    iconOnly
                    // The arrow keys do the same from the number.
                    tabIndex={-1}
                    data-slot={way < 0 ? "unit-input-decrement" : "unit-input-increment"}
                    aria-label={way < 0 ? words.decrease : words.increase}
                    disabled={
                      amount !== null &&
                      (way < 0
                        ? least !== undefined && amount <= least
                        : most !== undefined && amount >= most)
                    }
                    // The focus stays where it is: at the most, this button can't hold it.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) =>
                      move(way, way < 0 ? "decrement-press" : "increment-press", event.nativeEvent)
                    }
                  >
                    {way < 0 ? <MinusIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
                  </InputGroupButton>
                ))}
              </InputGroupAddon>
            )}
            <InputGroupAddon align="end" divided data-slot="unit-input-unit">
              {chooses ? (
                <Select
                  name={names?.[1]}
                  form={form}
                  value={current.unit}
                  onValueChange={(next, { event }) => next !== null && changeUnit(next, event)}
                  disabled={disabled}
                  readOnly={readOnly}
                >
                  <SelectTrigger
                    aria-label={words.unit}
                    data-slot="select-trigger"
                    className="gap-1"
                  >
                    <span
                      className="sr-only"
                      data-slot="unit-input-unit-name"
                      suppressHydrationWarning
                    >
                      {name("long")}
                    </span>
                    {/* As wide as the widest, so that the number stays where it is. */}
                    <span aria-hidden="true" data-slot="unit-input-units" className="grid">
                      {(known ? units : [unit, ...units]).map((each) => (
                        <span
                          key={each.value}
                          data-slot="unit-input-unit-short"
                          className={cn(
                            "[grid-area:1/1]",
                            each.value !== current.unit && "invisible",
                          )}
                          suppressHydrationWarning
                        >
                          {name("short", each)}
                        </span>
                      ))}
                    </span>
                  </SelectTrigger>
                  {/* Clear of the frame, which the button is less high than. */}
                  <SelectContent
                    ref={popup}
                    align="end"
                    sideOffset={10}
                    alignItemWithTrigger={false}
                  >
                    {units.map((each) => {
                      const long = name("long", each, 100);
                      const short = name("short", each, 100);
                      return (
                        <SelectItem
                          key={each.value}
                          value={each.value}
                          label={long}
                          className="[&>[data-slot=select-item-text]]:flex-1"
                        >
                          <span
                            data-slot="unit-input-option"
                            className="flex justify-between gap-4"
                          >
                            {long}
                            {short !== long && (
                              <span
                                aria-hidden="true"
                                data-slot="unit-input-option-short"
                                className="text-muted-foreground"
                              >
                                {short}
                              </span>
                            )}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              ) : (
                <InputGroupText
                  decorative
                  data-slot="unit-input-unit-short"
                  suppressHydrationWarning
                >
                  {name("short")}
                </InputGroupText>
              )}
            </InputGroupAddon>
            {!chooses && names && (
              <input
                type="hidden"
                name={names[1]}
                value={current.unit}
                form={form}
                disabled={disabled}
              />
            )}
            {/* Read after the number, which would else be a number of nothing. */}
            <span id={`${id}-unit`} hidden suppressHydrationWarning>
              {name("long")}
            </span>
            {region}
          </InputGroup>
        );
      }}
    </FormValue>
  );
});
