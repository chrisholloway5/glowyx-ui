"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { ImagePlusIcon, XIcon } from "lucide-react";
import {
  type ChangeEvent,
  createContext,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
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
import { MoneyProvider, useMoney } from "../../hooks/use-money.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { formatDate } from "../../lib/date-format.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Checkbox } from "./checkbox.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { Field, FieldError, FieldLabel, Fieldset, FieldsetLegend } from "./field.js";
import { FileThumb } from "./file-item.js";
import { FormValue } from "./form-value.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import {
  OrderSummary,
  OrderSummaryHeader,
  type OrderSummaryLabels,
  type OrderSummaryProps,
  OrderSummaryRow,
  type OrderSummaryRowOwnProps,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "./order-summary.js";
import { QuantityStepper, type QuantityStepperLabels } from "./quantity-stepper.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Textarea } from "./textarea.js";

type Density = "comfortable" | "compact";
type Size = "sm" | "md";
/** Whether something is asked for, and has to be there. */
type Asked = "none" | "optional" | "required";

/** One thing of the order. */
export interface ReturnsPickerProduct {
  id: string;
  /** What it is, such as "Linen shirt". */
  name: string;
  /** The address of a picture, or a drawing of your own. */
  image?: ReactNode | undefined;
  /** What was chosen: `{ label: "Size", value: "M" }`. */
  options?: readonly { label: string; value: string }[] | undefined;
  /** How many were bought. */
  quantity: number;
  /** How many of them can still go back. Default: all. */
  returnable?: number | undefined;
  /** The last day it can go back, as a plain day: `"2027-01-14"`. It is only shown. */
  until?: string | undefined;
  /** Why it can't go back, such as "Sale goods can't be returned". It stays in the list. */
  blocked?: string | undefined;
  /** What one of them cost. */
  price?: MoneyAmount | undefined;
}

export interface ReturnsPickerReasonOption {
  value: string;
  label: string;
  /** Whether a few words are asked for with this reason. Default `"none"`. */
  note?: Asked | undefined;
  /** Whether pictures are asked for with this reason. Default `"none"`. */
  photo?: Asked | undefined;
}

export interface ReturnsPickerOutcome {
  value: string;
  /** What people get, such as "Money back". */
  label: string;
  /** A few words below it, such as "To the card you paid with". */
  detail?: ReactNode | undefined;
}

/** One thing that goes back. */
export interface ReturnsPickerLine {
  id: string;
  quantity: number;
  reason?: string | undefined;
  /** Only while the reason asks for one. */
  note?: string | undefined;
  /** Only while the reason asks for them. */
  photos?: readonly File[] | undefined;
}

export type ReturnsPickerValue = readonly ReturnsPickerLine[];

export interface ReturnsPickerLabels {
  /** The heading of the list. Default "What are you sending back?". */
  title: string;
  /** Default "Return all". */
  returnAll: string;
  /** At the end of that row. Default "2 of 5 chosen". */
  chosen: (count: { chosen: number; of: number }) => string;
  /** Default "3 bought". */
  bought: (quantity: number) => string;
  /** Default "1 already returned". */
  returned: (quantity: number) => string;
  /** When there is nothing left of it to return. Default "Already returned". */
  allReturned: string;
  /** Default "Return until 14 January". */
  until: (day: string) => string;
  /** The same for what can't go back. Default "Was possible until 14 January". */
  wasUntil: (day: string) => string;
  /** The price of one, when there are several. Default "€49.00 each". */
  each: (price: string) => string;
  /** When nothing can go back. Default "Nothing in this order can go back.". */
  nothing: string;
  /** Default "Quantity". */
  quantity: string;
  /** Behind the quantity. Default "of 2". */
  of: (max: number) => string;
  /** For one more than can go back. Default "Only 2 can go back". */
  limit: (max: string) => string;
  /** Default "Reason". */
  reason: string;
  /** Default "Choose a reason". */
  chooseReason: string;
  /** Takes the reason back, where it is optional. Default "Rather not say". */
  noReason: string;
  /** Default "Tell us more". */
  note: string;
  /** Default "Pictures". */
  photos: string;
  /** Default "Add a picture". */
  addPhoto: string;
  /** Default "Remove dent.jpg". */
  removePhoto: (name: string) => string;
  /** Behind the label of what can be left out. Default "optional". */
  optional: string;
  /** The heading of the outcomes. Default "What would you like for it?". */
  outcome: string;
  /** Default "Tick what you want to send back.". */
  missingItems: string;
  /** Default "Choose a reason.". */
  missingReason: string;
  /** Default "Write a few words.". */
  missingNote: string;
  /** Default "Add a picture.". */
  missingPhoto: string;
  /** Default "Choose one of these.". */
  missingOutcome: string;
  /** In the summary while nothing is ticked. Default "Tick what you send back, and your refund shows here.". */
  noRefund: string;
}

const defaultLabels: ReturnsPickerLabels = {
  title: "What are you sending back?",
  returnAll: "Return all",
  chosen: ({ chosen, of }) => `${chosen} of ${of} chosen`,
  bought: (quantity) => `${quantity} bought`,
  returned: (quantity) => `${quantity} already returned`,
  allReturned: "Already returned",
  until: (day) => `Return until ${day}`,
  wasUntil: (day) => `Was possible until ${day}`,
  each: (price) => `${price} each`,
  nothing: "Nothing in this order can go back.",
  quantity: "Quantity",
  of: (max) => `of ${max}`,
  limit: (max) => `Only ${max} can go back`,
  reason: "Reason",
  chooseReason: "Choose a reason",
  noReason: "Rather not say",
  note: "Tell us more",
  photos: "Pictures",
  addPhoto: "Add a picture",
  removePhoto: (name) => `Remove ${name}`,
  optional: "optional",
  outcome: "What would you like for it?",
  missingItems: "Tick what you want to send back.",
  missingReason: "Choose a reason.",
  missingNote: "Write a few words.",
  missingPhoto: "Add a picture.",
  missingOutcome: "Choose one of these.",
  noRefund: "Tick what you send back, and your refund shows here.",
};

/** How many of it can go back. */
function leftOf({ blocked, quantity, returnable = quantity }: ReturnsPickerProduct): number {
  return blocked ? 0 : Math.max(0, Math.min(quantity, Math.floor(returnable)));
}

const asks = (reasons: readonly ReturnsPickerReasonOption[], reason: string | undefined) => {
  const { note = "none", photo = "none" } = reasons.find(({ value }) => value === reason) ?? {};
  return { note, photo };
};

/** In the order of the list, never more than can go back, and without what the reason doesn't ask for. */
function tidy(
  items: readonly ReturnsPickerProduct[],
  reasons: readonly ReturnsPickerReasonOption[],
  value: ReturnsPickerValue,
): ReturnsPickerLine[] {
  const lines: ReturnsPickerLine[] = [];
  for (const item of items) {
    const left = leftOf(item);
    const line = value.find(({ id }) => id === item.id);
    if (!line || left === 0) continue;
    const { reason, note, photos } = line;
    const asked = asks(reasons, reason);
    lines.push({
      id: item.id,
      quantity: Math.min(left, Math.max(1, Math.floor(line.quantity) || 1)),
      ...(reason && { reason }),
      ...(note && asked.note !== "none" && { note }),
      ...(photos?.length && asked.photo !== "none" && { photos }),
    });
  }
  return lines;
}

interface PickerContextValue {
  items: readonly ReturnsPickerProduct[];
  reasons: readonly ReturnsPickerReasonOption[];
  lines: readonly ReturnsPickerLine[];
  /** Changes what is ticked or ticks it. Null unticks. */
  change: (id: string, patch: Partial<ReturnsPickerLine> | null, event: Event) => void;
  reasonRequired: boolean;
  name: string | undefined;
  density: Density;
  size: Size;
  disabled: boolean;
  /** The id of the error of the list, while there is one. */
  errorId: string | undefined;
  words: ReturnsPickerLabels;
  quantityLabels: Partial<QuantityStepperLabels> | undefined;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`${part} has to stand in a ReturnsPicker.`);
  return picker;
}

interface ItemContextValue {
  line: ReturnsPickerLine;
  /** The start of its names in the form's data. None while it folds. */
  prefix: string | undefined;
  open: boolean;
}

const ItemContext = createContext<ItemContextValue | null>(null);

/** Two things beside each other, as long as there is room for both. */
const beside = "flex min-w-0 flex-1 flex-wrap items-start gap-x-3";

/** For a control alone: those that share a Field share its id as well. */
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export interface ReturnsPickerOwnProps {
  /** The things of the order, also those that can't go back. */
  items: readonly ReturnsPickerProduct[];
  /** What goes back, when you keep it yourself. */
  value?: ReturnsPickerValue | undefined;
  /** What is ticked at the start, and after a form's reset. Default nothing. */
  defaultValue?: ReturnsPickerValue | undefined;
  /** Runs for each change, with everything that goes back. */
  onValueChange?: ((value: ReturnsPickerValue, details: { event: Event }) => void) | undefined;
  /** What people can say about why. Without any, nobody is asked. */
  reasons?: readonly ReturnsPickerReasonOption[] | undefined;
  /** Whether a reason has to be given. Default `false`. */
  reasonRequired?: boolean | undefined;
  /** What people can get for it. With any, one of them has to be chosen. */
  outcomes?: readonly ReturnsPickerOutcome[] | undefined;
  /** What was chosen of them, when you keep it yourself. */
  outcome?: string | null | undefined;
  /** What is chosen of them at the start. Default none. */
  defaultOutcome?: string | null | undefined;
  /** Runs when one of the outcomes is chosen. */
  onOutcomeChange?: ((outcome: string, details: { event: Event }) => void) | undefined;
  /** Draws a row yourself: a ReturnsPickerItem with what you put in it. */
  renderItem?: ((item: ReturnsPickerProduct) => ReactNode) | undefined;
  /** Pictures of 56 or 40px, and the room around them. Default `"comfortable"`. */
  density?: Density | undefined;
  /** Text of 13 or 14px. Default `"md"`. */
  size?: Size | undefined;
  /** A form isn't sent while nothing is ticked. Default `false`. */
  required?: boolean | undefined;
  /** Nothing can be changed, and a form gets nothing. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * The start of the names in a form's data: with `"returns"` they are `returns[0].id`,
   * `returns[0].quantity`, `.reason`, `.note` and `.photos`. Without it a form gets nothing.
   */
  name?: string | undefined;
  /** The name of the outcome in a form's data. Default `"outcome"`. */
  outcomeName?: string | undefined;
  /** An ISO 4217 code such as "EUR". Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** The language of prices and days. Default: the MoneyProvider's, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<ReturnsPickerLabels> | undefined;
  /** The words of the steppers. */
  quantityLabels?: Partial<QuantityStepperLabels> | undefined;
  /** A ReturnsPickerSummary and what else belongs beside the list. In a narrow place it stands below. */
  children?: ReactNode | undefined;
}

export type ReturnsPickerProps = ReturnsPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ReturnsPickerOwnProps>;

/** Lets people say what of an order they send back, how many, and why. Put it in a Form. */
export const ReturnsPicker = forwardRef<HTMLDivElement, ReturnsPickerProps>(function ReturnsPicker(
  { currency, locale, ...props },
  ref,
) {
  return (
    <MoneyProvider currency={currency} locale={locale}>
      <Picker ref={ref} {...props} />
    </MoneyProvider>
  );
});

const nothing: ReturnsPickerValue = [];
const noReasons: readonly ReturnsPickerReasonOption[] = [];

const Picker = forwardRef<HTMLDivElement, Omit<ReturnsPickerProps, "currency" | "locale">>(
  function Picker(
    {
      items,
      value,
      defaultValue = nothing,
      onValueChange,
      reasons = noReasons,
      reasonRequired = false,
      outcomes,
      outcome,
      defaultOutcome = null,
      onOutcomeChange,
      renderItem,
      density = "comfortable",
      size = "md",
      required = false,
      disabled = false,
      name,
      outcomeName = "outcome",
      labels,
      quantityLabels,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const id = useId();
    const { key, ref } = useFormReset(forwardedRef);
    const [given, setGiven] = useResetValue(key, value, defaultValue, same);
    const [chosenOutcome, setOutcome] = useResetValue<string | null>(key, outcome, defaultOutcome);
    const [failed, setFailed] = useState(false);
    const lines = useMemo(() => tidy(items, reasons, given), [items, reasons, given]);

    /** All that was entered, also in rows that aren't ticked now and for another reason. */
    const memory = useRef({ of: key, lines: new Map<string, ReturnsPickerLine>() });
    const remembered = () => {
      if (memory.current.of !== key) memory.current = { of: key, lines: new Map() };
      return memory.current.lines;
    };
    const wholeOf = (id: string): ReturnsPickerLine | undefined => {
      const line = lines.find((line) => line.id === id);
      const before = remembered().get(id);
      if (!line) return before;
      const asked = asks(reasons, line.reason);
      return {
        ...line,
        note: asked.note === "none" ? before?.note : line.note,
        photos: asked.photo === "none" ? before?.photos : line.photos,
      };
    };

    const open = items.filter((item) => leftOf(item) > 0);
    const most = open.reduce((sum, item) => sum + leftOf(item), 0);
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);

    const write = (next: ReturnsPickerValue, event: Event) => {
      const tidied = tidy(items, reasons, next);
      setGiven(tidied);
      onValueChange?.(tidied, { event });
    };
    const change = useStableCallback(
      (id: string, patch: Partial<ReturnsPickerLine> | null, event: Event) => {
        const item = items.find((item) => item.id === id);
        const whole = { id, quantity: item ? leftOf(item) : 1, ...wholeOf(id), ...patch };
        remembered().set(id, whole);
        const others = lines.filter((line) => line.id !== id);
        write(patch ? [...others, whole] : others, event);
      },
    );
    const changeAll = (all: boolean, event: Event) => {
      const next = open.map((item) => {
        const whole = { ...wholeOf(item.id), id: item.id, quantity: leftOf(item) };
        remembered().set(item.id, whole);
        return whole;
      });
      write(all ? next : [], event);
    };

    const list = useRef<HTMLDivElement>(null);
    /** What a form gives the focus to. */
    const focusRef = useMemo<RefObject<HTMLElement | null>>(
      () => ({
        get current() {
          return (
            list.current?.querySelector<HTMLElement>("[role=checkbox]:not([data-disabled])") ?? null
          );
        },
      }),
      [],
    );

    const errorId = failed ? `${id}-error` : undefined;
    const latest: PickerContextValue = {
      items,
      reasons,
      lines,
      change,
      reasonRequired,
      name,
      density,
      size,
      disabled,
      errorId,
      words,
      quantityLabels,
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: labels stands for the words made of it.
    const context = useMemo(
      () => latest,
      // eslint-disable-next-line -- labels stands for the words made of it, and the functions stay the same
      [
        items,
        reasons,
        lines,
        reasonRequired,
        name,
        density,
        size,
        disabled,
        errorId,
        labels,
        quantityLabels,
      ],
    );

    return (
      <div
        ref={ref}
        data-slot="returns-picker"
        data-density={density}
        data-size={size}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "@container w-full min-w-0 text-foreground leading-5",
          size === "sm" ? "text-[0.8125rem]" : "text-sm",
          className,
        )}
        {...props}
      >
        <PickerContext.Provider value={context}>
          {/* A Field around the picker is about all of it, and would give each control its name and label. */}
          <BaseField.Root render={contentsOnly}>
            <div
              data-slot="returns-picker-layout"
              className="grid min-w-0 items-start gap-6 @3xl:has-[>[data-slot=returns-picker-aside]]:grid-cols-[minmax(0,1fr)_19rem] @3xl:gap-8"
            >
              <div
                data-slot="returns-picker-main"
                className="flex min-w-0 flex-col gap-(--glowyx-returns-picker-gap,--spacing(6))"
              >
                <Fieldset
                  data-slot="returns-picker-items"
                  disabled={disabled}
                  aria-describedby={errorId}
                  className="m-0 min-w-0 gap-2.5 border-0 p-0"
                >
                  <FieldsetLegend
                    data-slot="returns-picker-title"
                    className={size === "sm" ? "text-[0.8125rem]" : undefined}
                  >
                    {words.title}
                  </FieldsetLegend>
                  {open.length === 0 && (
                    <p data-slot="returns-picker-nothing" className="m-0 wrap-anywhere">
                      {words.nothing}
                    </p>
                  )}
                  {items.length > 0 && (
                    <div
                      ref={list}
                      data-slot="returns-picker-box"
                      className="min-w-0 rounded-(--glowyx-returns-picker-radius,--theme(--radius-lg)) border border-border bg-card [&>:first-child>li:first-child]:rounded-t-[calc(var(--glowyx-returns-picker-radius,var(--radius))-1px)]"
                    >
                      {open.length > 1 && (
                        <label
                          data-slot="returns-picker-all"
                          data-disabled={disabled ? "" : undefined}
                          className={cn(
                            "flex min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 rounded-t-[calc(var(--glowyx-returns-picker-radius,var(--radius))-1px)] border-border border-b px-3 transition-colors duration-150 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) motion-reduce:transition-none",
                            "[@media(hover:hover)]:[&:where(:hover:not([data-disabled]))]:bg-[--theme(--color-foreground/4%)]",
                            density === "compact" ? "min-h-9 py-1.5" : "min-h-11 py-2.5",
                          )}
                        >
                          <BaseField.Root render={contentsOnly}>
                            <Checkbox
                              checked={count === most}
                              indeterminate={count > 0 && count < most}
                              disabled={disabled}
                              aria-labelledby={`${id}-all`}
                              aria-describedby={errorId ? `${id}-count ${errorId}` : `${id}-count`}
                              aria-invalid={errorId ? true : undefined}
                              onCheckedChange={(all, { event }) => changeAll(all, event)}
                            />
                          </BaseField.Root>
                          <span className={cn("glowyx", beside)}>
                            <span
                              id={`${id}-all`}
                              data-slot="returns-picker-all-label"
                              className="min-w-0 flex-1 basis-16 font-medium wrap-anywhere"
                            >
                              {words.returnAll}
                            </span>
                            <span
                              id={`${id}-count`}
                              data-slot="returns-picker-count"
                              className="max-w-full shrink-0 text-muted-foreground text-xs leading-5 tabular-nums"
                            >
                              {words.chosen({ chosen: count, of: most })}
                            </span>
                          </span>
                        </label>
                      )}
                      {/* Safari takes a list without marks for no list, unless it says so. */}
                      <ul
                        // biome-ignore lint/a11y/noRedundantRoles: see above
                        role="list"
                        data-slot="returns-picker-list"
                        className="m-0 list-none p-0"
                      >
                        {items.map((item) => (
                          <Fragment key={item.id}>
                            {renderItem ? renderItem(item) : <ReturnsPickerItem item={item} />}
                          </Fragment>
                        ))}
                      </ul>
                    </div>
                  )}
                  <BaseField.Root
                    render={<div />}
                    data-slot="returns-picker-field"
                    // Holds the input that can't be seen, and has no height of its own.
                    className="relative empty:hidden not-has-[[data-slot=field-error]]:-mt-2.5"
                  >
                    <FormValue
                      value={lines.length > 0 ? "chosen" : null}
                      required={required && open.length > 0}
                      disabled={disabled}
                      focusRef={focusRef}
                    >
                      {(field) => (
                        <>
                          <Relay failed={field.invalid} onChange={setFailed} />
                          {field.invalid && (
                            <FieldError id={`${id}-error`}>{words.missingItems}</FieldError>
                          )}
                        </>
                      )}
                    </FormValue>
                  </BaseField.Root>
                </Fieldset>
                {outcomes && outcomes.length > 0 && open.length > 0 && (
                  <Outcomes
                    outcomes={outcomes}
                    name={name && outcomeName}
                    value={chosenOutcome}
                    onChange={(next, event) => {
                      setOutcome(next);
                      onOutcomeChange?.(next, { event });
                    }}
                  />
                )}
              </div>
              {children != null && children !== false && (
                <div
                  data-slot="returns-picker-aside"
                  className="flex min-w-0 flex-col gap-4 @3xl:sticky @3xl:top-4"
                >
                  {children}
                </div>
              )}
            </div>
          </BaseField.Root>
        </PickerContext.Provider>
      </div>
    );
  },
);

/** Tells the picker what its Field found, which only a part of the Field can read. */
function Relay({ failed, onChange }: { failed: boolean; onChange: (failed: boolean) => void }) {
  useIsomorphicLayoutEffect(() => onChange(failed), [failed, onChange]);
  return null;
}

/** Our words for what is missing, or a server's. */
function Problem({ missing }: { missing: string }) {
  return (
    <BaseField.Validity>
      {({ validity }) =>
        validity.valueMissing ? <FieldError>{missing}</FieldError> : <FieldError />
      }
    </BaseField.Validity>
  );
}

function Outcomes({
  outcomes,
  name,
  value,
  onChange,
}: {
  outcomes: readonly ReturnsPickerOutcome[];
  name: string | undefined;
  value: string | null;
  onChange: (value: string, event: Event) => void;
}) {
  const { words, size, disabled } = usePicker("ReturnsPicker");
  const id = useId();
  return (
    <Field name={name} data-slot="returns-picker-outcomes" className="gap-2.5">
      <Fieldset
        disabled={disabled}
        render={
          <RadioGroup<string | null>
            value={value}
            required
            disabled={disabled}
            onValueChange={(next, { event }) => next !== null && onChange(next, event)}
          />
        }
        className="m-0 grid min-w-0 gap-2.5 border-0 p-0"
      >
        <FieldsetLegend
          data-slot="returns-picker-outcomes-title"
          className={size === "sm" ? "text-[0.8125rem]" : undefined}
        >
          {words.outcome}
        </FieldsetLegend>
        <div
          data-slot="returns-picker-outcomes-list"
          className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2.5"
        >
          {outcomes.map(({ value: own, label, detail }, i) => (
            <label
              key={own}
              data-slot="returns-picker-outcome"
              data-disabled={disabled ? "" : undefined}
              data-selected={own === value ? "" : undefined}
              className={cn(
                choiceClasses.surface,
                choiceClasses.selected,
                "gap-3 p-3 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
                "[@media(hover:hover)]:[&:where(:hover:not([data-disabled],[data-selected]))]:[--choice-edge:color-mix(in_oklab,var(--input)_60%,var(--foreground))]",
              )}
            >
              {/* Both stand in one Field, and each would take its id. */}
              <BaseField.Item render={contentsOnly}>
                <RadioGroupItem
                  value={own}
                  disabled={disabled}
                  aria-labelledby={`${id}-${i}`}
                  aria-describedby={detail ? `${id}-${i}-detail` : undefined}
                  className="mt-0.5"
                />
              </BaseField.Item>
              <span data-slot="returns-picker-outcome-text" className="flex min-w-0 flex-col">
                <span
                  id={`${id}-${i}`}
                  data-slot="returns-picker-outcome-label"
                  className={cn(
                    "font-medium wrap-anywhere",
                    disabled && "text-muted-foreground forced-colors:text-[GrayText]",
                  )}
                >
                  {label}
                </span>
                {detail && (
                  <span
                    id={`${id}-${i}-detail`}
                    data-slot="returns-picker-outcome-detail"
                    className="text-[0.8125rem] text-muted-foreground wrap-anywhere"
                  >
                    {detail}
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      </Fieldset>
      <Problem missing={words.missingOutcome} />
    </Field>
  );
}

const pictureSize: Record<Density, string> = { comfortable: "size-14", compact: "size-10" };

export interface ReturnsPickerItemOwnProps {
  /** One of the picker's `items`. */
  item: ReturnsPickerProduct;
  /** What opens below the quantity once it is ticked. Default a ReturnsPickerReason. */
  children?: ReactNode | undefined;
}

export type ReturnsPickerItemProps = ReturnsPickerItemOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ReturnsPickerItemOwnProps>;

/** One row of the list. The picker draws them itself: use this one in `renderItem`, to add to a row. */
export const ReturnsPickerItem = forwardRef<HTMLDivElement, ReturnsPickerItemProps>(
  function ReturnsPickerItem({ item, children, className, ...props }, ref) {
    const picker = usePicker("ReturnsPickerItem");
    const { words, lines, change, density, size, disabled: allDisabled, errorId } = picker;
    const id = useId();
    const { format, locale } = useMoney({}, "ReturnsPickerItem");

    const index = lines.findIndex((line) => line.id === item.id);
    const line = lines[index];
    // A row that folds shows what it had until it is shut.
    const [last, setLast] = useState(line);
    if (line && line !== last) setLast(line);
    const shown = line ?? last;
    const open = line !== undefined;
    const prefix = open && picker.name ? `${picker.name}[${index}]` : undefined;
    const context = useMemo<ItemContextValue | null>(
      () => (shown ? { line: shown, prefix, open } : null),
      [shown, prefix, open],
    );

    const left = leftOf(item);
    const isBlocked = left === 0;
    const disabled = allDisabled || isBlocked;
    const returned = item.blocked ? 0 : item.quantity - left;
    const day =
      item.until && formatDate(item.until, { locale, parts: { day: "numeric", month: "long" } });
    const why = isBlocked ? item.blocked || words.allReturned : "";
    const facts = [
      { slot: "bought", text: (item.quantity > 1 || returned > 0) && words.bought(item.quantity) },
      { slot: "returned", text: !isBlocked && returned > 0 && words.returned(returned) },
      { slot: "until", text: day && (isBlocked ? words.wasUntil(day) : words.until(day)) },
    ].filter((fact) => fact.text);
    const idsOf = (slots: readonly string[]) =>
      facts.filter(({ slot }) => slots.includes(slot)).map(({ slot }) => `${id}-${slot}`);
    const describedBy = [why && `${id}-why`, ...idsOf(["returned", "until"]), errorId]
      .filter(Boolean)
      .join(" ");
    const labelledBy = [`${id}-name`, item.options?.length && `${id}-options`, ...idsOf(["bought"])]
      .filter(Boolean)
      .join(" ");
    const quiet = isBlocked && "text-muted-foreground forced-colors:text-[GrayText]";

    return (
      <Collapsible
        ref={ref}
        open={open}
        render={<li />}
        data-slot="returns-picker-item"
        data-selected={open ? "" : undefined}
        data-blocked={isBlocked ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "min-w-0 border-border transition-colors duration-150 not-first:border-t motion-reduce:transition-none",
          "last:rounded-b-[calc(var(--glowyx-returns-picker-radius,var(--radius))-1px)]",
          "data-selected:bg-[--theme(--color-primary/7%)]",
          className,
        )}
        {...props}
      >
        <label
          data-slot="returns-picker-row"
          className={cn(
            "flex min-w-0 items-start gap-3 rounded-[inherit] px-3 transition-colors duration-150 motion-reduce:transition-none",
            density === "compact" ? "py-2" : "py-3",
            // What has opened below it goes on to the edge.
            open && "rounded-b-none",
            disabled
              ? "cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:text-[GrayText]"
              : "cursor-(--glowyx-cursor-action,pointer) [@media(hover:hover)]:hover:bg-[--theme(--color-foreground/4%)]",
          )}
        >
          <BaseField.Root render={contentsOnly}>
            <Checkbox
              checked={open}
              disabled={disabled}
              aria-labelledby={labelledBy}
              aria-describedby={describedBy || undefined}
              aria-invalid={errorId && !isBlocked ? true : undefined}
              onCheckedChange={(next, { event }) => change(item.id, next ? {} : null, event)}
              className="mt-0.5"
            />
          </BaseField.Root>
          {/* With large text the words go below the picture, and the price below the words. */}
          <span data-slot="returns-picker-product" className={beside}>
            <Picture image={item.image} density={density} faded={isBlocked} />
            <span data-slot="returns-picker-text" className={cn(beside, "basis-24")}>
              <span
                data-slot="returns-picker-words"
                className="flex min-w-0 flex-1 basis-32 flex-col"
              >
                <span
                  id={`${id}-name`}
                  data-slot="returns-picker-name"
                  className={cn("font-medium wrap-anywhere", quiet)}
                >
                  {item.name}
                </span>
                {item.options && item.options.length > 0 && (
                  <span
                    id={`${id}-options`}
                    data-slot="returns-picker-options"
                    className="flex flex-wrap gap-x-3 text-[0.8125rem] text-muted-foreground"
                  >
                    {item.options.map(({ label, value }) => (
                      <span
                        key={label}
                        data-slot="returns-picker-option"
                        className="min-w-0 wrap-anywhere"
                      >
                        {label}{" "}
                        <bdi
                          data-slot="returns-picker-option-value"
                          className={isBlocked ? undefined : "text-foreground"}
                        >
                          {value}
                        </bdi>
                      </span>
                    ))}
                  </span>
                )}
                {why && (
                  <span
                    id={`${id}-why`}
                    data-slot="returns-picker-why"
                    className="text-[0.8125rem] text-foreground wrap-anywhere"
                  >
                    {why}
                  </span>
                )}
                {facts.length > 0 && (
                  <span
                    data-slot="returns-picker-facts"
                    className="text-[0.8125rem] text-muted-foreground tabular-nums wrap-anywhere"
                  >
                    {facts.map(({ slot, text }, i) => (
                      <Fragment key={slot}>
                        {i > 0 && <span aria-hidden="true"> · </span>}
                        <span
                          id={`${id}-${slot}`}
                          data-slot={`returns-picker-${slot}`}
                          suppressHydrationWarning
                        >
                          {text}
                        </span>
                      </Fragment>
                    ))}
                  </span>
                )}
              </span>
              {item.price !== undefined && (
                <span
                  data-slot="returns-picker-price"
                  className={cn("max-w-full shrink-0 text-end tabular-nums", quiet)}
                  suppressHydrationWarning
                >
                  {item.quantity > 1 ? words.each(format(item.price)) : format(item.price)}
                </span>
              )}
            </span>
          </span>
        </label>
        <CollapsibleContent className="duration-200">
          {context && (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset would put its legend, the name, here a second time
            <div
              role="group"
              aria-labelledby={`${id}-name`}
              data-slot="returns-picker-details"
              className={cn(
                "flex min-w-0 flex-col gap-4 px-3 pt-1 pb-4 not-has-[>:not(input)]:hidden",
                // Below the name: past the checkbox, the picture (10 or 14) and three gaps of 3.
                density === "compact"
                  ? "@md:ps-[calc(1rem+--spacing(19))]"
                  : "@md:ps-[calc(1rem+--spacing(23))]",
              )}
            >
              <ItemContext.Provider value={context}>
                {prefix && !disabled && (
                  <>
                    <input type="hidden" name={`${prefix}.id`} value={item.id} />
                    <input
                      type="hidden"
                      name={`${prefix}.quantity`}
                      value={context.line.quantity}
                    />
                  </>
                )}
                {left > 1 && (
                  <div data-slot="returns-picker-quantity" className="flex flex-col gap-1.5">
                    <span
                      aria-hidden="true"
                      data-slot="returns-picker-quantity-label"
                      className="font-medium"
                    >
                      {words.quantity}
                    </span>
                    <div
                      data-slot="returns-picker-quantity-row"
                      className="flex flex-wrap items-start gap-x-2.5"
                    >
                      <BaseField.Root render={contentsOnly}>
                        <QuantityStepper
                          size={size === "sm" ? "sm" : "md"}
                          itemName={item.name}
                          value={context.line.quantity}
                          max={left}
                          disabled={disabled}
                          labels={{
                            quantity: (name) => `${words.quantity}, ${name}`,
                            max: words.limit,
                            ...picker.quantityLabels,
                          }}
                          onValueChange={(quantity, { event }) =>
                            change(item.id, { quantity }, event)
                          }
                        />
                      </BaseField.Root>
                      <span
                        data-slot="returns-picker-of"
                        className={cn(
                          "text-muted-foreground tabular-nums",
                          size === "sm" ? "leading-8" : "leading-10",
                        )}
                      >
                        {words.of(left)}
                      </span>
                    </div>
                  </div>
                )}
                {children ?? <ReturnsPickerReason />}
              </ItemContext.Provider>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    );
  },
);

function Picture({
  image,
  density,
  faded,
}: {
  image: ReactNode;
  density: Density;
  faded: boolean;
}) {
  return (
    <span
      data-slot="returns-picker-picture"
      className={cn(
        "block shrink-0 overflow-hidden rounded-md [&>*]:block [&>*]:size-full",
        pictureSize[density],
        faded && "opacity-50 grayscale",
      )}
    >
      {image == null || typeof image === "string" ? (
        <Image
          src={image ?? undefined}
          alt=""
          ratio="square"
          frame="line"
          className="rounded-md"
          fallback={
            <ImagePlaceholder render={<span />} kind="product" size="sm" className="size-full" />
          }
        />
      ) : (
        image
      )}
    </span>
  );
}

export type ReturnsPickerReasonProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** Asks for the reason, and for the note and the pictures that go with it. */
export const ReturnsPickerReason = forwardRef<HTMLDivElement, ReturnsPickerReasonProps>(
  function ReturnsPickerReason({ className, ...props }, ref) {
    const { reasons, reasonRequired, words, size, disabled, change } =
      usePicker("ReturnsPickerReason");
    const item = useContext(ItemContext);
    if (!item) throw new Error("ReturnsPickerReason has to stand in a ReturnsPickerItem.");
    if (reasons.length === 0) return null;
    const { line, prefix, open } = item;
    const asked = asks(reasons, line.reason);
    const nameOf = (field: string) => prefix && `${prefix}.${field}`;
    const label = (text: string, required: boolean) => (
      <FieldLabel className={size === "sm" ? "text-[0.8125rem]" : undefined}>
        <span data-slot="returns-picker-field-label">
          {text}
          {!required && (
            <span
              data-slot="returns-picker-optional"
              className="font-normal text-muted-foreground"
            >{` (${words.optional})`}</span>
          )}
        </span>
      </FieldLabel>
    );
    return (
      <div
        ref={ref}
        data-slot="returns-picker-reason"
        className={cn("flex min-w-0 flex-col gap-4", className)}
        {...props}
      >
        <Field name={nameOf("reason")} disabled={disabled}>
          {label(words.reason, reasonRequired)}
          <Select<string | null>
            items={reasons}
            value={line.reason ?? null}
            required={reasonRequired && open}
            onValueChange={(reason, { event }) =>
              change(line.id, { reason: reason ?? undefined }, event)
            }
          >
            <SelectTrigger size={size} className="max-w-sm">
              <SelectValue placeholder={words.chooseReason} />
            </SelectTrigger>
            <SelectContent>
              {reasons.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
              {!reasonRequired && line.reason && (
                <SelectItem value={null} className="text-muted-foreground">
                  {words.noReason}
                </SelectItem>
              )}
            </SelectContent>
          </Select>
          <Problem missing={words.missingReason} />
        </Field>
        {asked.note !== "none" && (
          <Field name={nameOf("note")} disabled={disabled}>
            {label(words.note, asked.note === "required")}
            <Textarea
              rows={2}
              autoGrow
              value={line.note ?? ""}
              required={asked.note === "required" && open}
              onValueChange={(note, { event }) => change(line.id, { note }, event)}
              className="min-h-16 max-w-sm"
            />
            <Problem missing={words.missingNote} />
          </Field>
        )}
        {asked.photo !== "none" && (
          <Field name={nameOf("photos")} disabled={disabled}>
            {label(words.photos, asked.photo === "required")}
            <Photos
              photos={line.photos ?? noPhotos}
              required={asked.photo === "required" && open}
              disabled={disabled}
              words={words}
              onChange={(photos, event) => change(line.id, { photos }, event)}
            />
            <Problem missing={words.missingPhoto} />
          </Field>
        )}
      </div>
    );
  },
);

const noPhotos: readonly File[] = [];

const keyOf = (file: File) => `${file.name} ${file.size} ${file.lastModified}`;

/** Gives the input all pictures, or a form would send only those that were picked last. */
function handOver(input: HTMLInputElement | null, photos: readonly File[]) {
  if (!input || typeof DataTransfer === "undefined") return;
  const all = new DataTransfer();
  for (const photo of photos) all.items.add(photo);
  input.files = all.files;
}

function Photos({
  photos,
  required,
  disabled,
  words,
  onChange,
}: {
  photos: readonly File[];
  required: boolean;
  disabled: boolean;
  words: ReturnsPickerLabels;
  onChange: (photos: readonly File[], event: Event) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useIsomorphicLayoutEffect(() => handOver(input.current, photos), [photos]);

  const add = (event: ChangeEvent<HTMLInputElement>) => {
    const known = new Set(photos.map(keyOf));
    // What is dropped on the input passes by `accept`.
    const more = [...(event.currentTarget.files ?? [])].filter(
      (file) => file.type.startsWith("image/") && !known.has(keyOf(file)),
    );
    if (more.length > 0) onChange([...photos, ...more], event.nativeEvent);
    // Closing the dialog without a choice empties the input.
    else handOver(input.current, photos);
  };

  return (
    <div data-slot="returns-picker-photos" className="flex min-w-0 flex-wrap items-start gap-3">
      {photos.length > 0 && (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list, unless it says so.
          role="list"
          data-slot="returns-picker-photo-list"
          className="m-0 flex min-w-0 list-none flex-wrap gap-3 p-0"
        >
          {photos.map((photo) => (
            <Photo
              key={keyOf(photo)}
              photo={photo}
              disabled={disabled}
              label={words.removePhoto(photo.name)}
              onRemove={(event) => {
                onChange(
                  photos.filter((each) => each !== photo),
                  event,
                );
                // Its button goes with it.
                input.current?.focus({ preventScroll: true });
              }}
            />
          ))}
        </ul>
      )}
      {/* The input lies over all of it, so a picture can also be dropped here. */}
      <span
        data-slot="returns-picker-add-photo"
        className={cn(
          "relative inline-flex min-h-16 min-w-0 items-center gap-2 rounded-md border border-input border-dashed bg-background px-4 py-2 text-foreground transition-colors duration-150 motion-reduce:transition-none",
          "[@media(hover:hover)]:hover:bg-muted has-focus-visible:border-ring has-focus-visible:ring-(length:--glowyx-ring-width,3px) has-focus-visible:ring-ring",
          "has-aria-invalid:border-destructive has-aria-invalid:ring-(length:--glowyx-ring-width,3px) has-aria-invalid:ring-destructive/25 has-aria-invalid:has-focus-visible:ring-destructive",
          "has-disabled:opacity-50 forced-colors:has-disabled:border-[GrayText] forced-colors:has-disabled:text-[GrayText] forced-colors:has-disabled:opacity-100",
          "forced-colors:has-aria-invalid:border-2 forced-colors:has-focus-visible:outline-2",
        )}
      >
        <ImagePlusIcon
          aria-hidden="true"
          data-slot="returns-picker-add-photo-icon"
          className="size-5 shrink-0 text-muted-foreground"
        />
        <span
          aria-hidden="true"
          data-slot="returns-picker-add-photo-text"
          className="min-w-0 font-medium wrap-anywhere"
        >
          {words.addPhoto}
        </span>
        <BaseField.Control
          ref={input}
          type="file"
          accept="image/*"
          multiple
          // Asked here and not of the browser: a test and an old one can't fill the input themselves.
          required={required && photos.length === 0}
          disabled={disabled}
          onChange={add}
          data-slot="returns-picker-photo-input"
          className="absolute inset-0 size-full cursor-(--glowyx-cursor-action,pointer) opacity-0 disabled:cursor-(--glowyx-cursor-disabled,not-allowed)"
        />
      </span>
    </div>
  );
}

function Photo({
  photo,
  label,
  disabled,
  onRemove,
}: {
  photo: File;
  label: string;
  disabled: boolean;
  onRemove: (event: Event) => void;
}) {
  const src = useObjectUrl(photo);
  return (
    <li data-slot="returns-picker-photo" className="relative size-16">
      <span
        data-slot="returns-picker-photo-frame"
        className="flex size-full items-center justify-center overflow-hidden rounded-md border border-border bg-background"
      >
        <FileThumb name={photo.name} type={photo.type} src={src} size="full" className="h-full" />
      </span>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={(event) => onRemove(event.nativeEvent)}
        data-slot="returns-picker-photo-remove"
        className="absolute -end-2 -top-2 flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border border-border bg-background p-0 text-foreground shadow-xs hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:cursor-(--glowyx-cursor-disabled,not-allowed)"
      >
        <XIcon
          aria-hidden="true"
          data-slot="returns-picker-photo-remove-icon"
          className="size-3.5"
        />
      </button>
    </li>
  );
}

const summaryLabels: Partial<OrderSummaryLabels> = {
  title: "Your refund",
  total: "Refund",
  estimatedTotal: "Estimated refund",
  barTotal: (total) => `, ${total}`,
  barEstimatedTotal: (total) => `, estimated ${total}`,
  pending: "Being worked out",
  announced: (total) => `Your refund is now ${total}`,
};

export interface ReturnsPickerSummaryOwnProps {
  /** What people get back. You work it out: pass the old one with `busy` until the new one is there. */
  total?: MoneyAmount | null | undefined;
  /**
   * What it is made of, as Order Summary's rows. What is taken off has a row of its own, with a minus:
   * `{ label: "Return postage", value: "-4.90" }`.
   */
  rows?: readonly OrderSummaryRowOwnProps[] | undefined;
  /** Has a screen reader say a new refund. Default `true`. */
  announce?: boolean | undefined;
  /** What stands below, such as when the money comes, and the button that sends the form. */
  children?: ReactNode | undefined;
}

export type ReturnsPickerSummaryProps = ReturnsPickerSummaryOwnProps &
  Omit<OrderSummaryProps, keyof ReturnsPickerSummaryOwnProps>;

/** What people get back, in an Order Summary. While nothing is ticked it says what to do. */
export const ReturnsPickerSummary = forwardRef<HTMLElement, ReturnsPickerSummaryProps>(
  function ReturnsPickerSummary(
    { total, rows, announce: announces = true, busy = false, labels, children, ...props },
    ref,
  ) {
    const { lines, words, size } = usePicker("ReturnsPickerSummary");
    const { format } = useMoney({}, "ReturnsPickerSummary");
    const { announce, region } = useAnnounce({ delay: 700 });
    const all = { ...summaryLabels, ...labels };
    const isEmpty = lines.length === 0;
    const isKnown = total != null && total !== "";

    const said = useRef(total);
    const say = useStableCallback(() => {
      if (busy || !isKnown || said.current === total) return;
      said.current = total;
      if (announces && !isEmpty) announce(all.announced?.(format(total)) ?? "");
    });
    // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
    useEffect(say, [total, busy, say]);

    return (
      <OrderSummary
        ref={ref}
        total={isEmpty ? null : total}
        busy={busy && !isEmpty}
        size={size}
        labels={all}
        {...props}
      >
        <OrderSummaryHeader />
        {isEmpty ? (
          <p data-slot="returns-picker-no-refund" className="m-0 text-muted-foreground">
            {words.noRefund}
          </p>
        ) : (
          <>
            {(!isKnown || (rows && rows.length > 0)) && (
              <OrderSummaryRows>
                {isKnown ? (
                  rows?.map((row, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a label may be a node, and the rows keep their order
                    <OrderSummaryRow key={i} {...row} />
                  ))
                ) : (
                  <OrderSummaryRow label={all.total} pending />
                )}
              </OrderSummaryRows>
            )}
            {isKnown && <OrderSummaryTotal />}
          </>
        )}
        {children}
        {region}
      </OrderSummary>
    );
  },
);
