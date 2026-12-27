"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { EllipsisIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  version,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, type UseMoneyReturn, useMoney } from "../../hooks/use-money.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { LateMenu } from "../../lib/late-menu.js";
import type { MoneyAmount } from "../../lib/money.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button, type ButtonProps } from "./button.js";
import {
  ChoiceCardDescription,
  ChoiceCardMeta,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { Fieldset, type FieldsetProps } from "./field.js";
import { FormValue } from "./form-value.js";
import { InlineMessage } from "./inline-message.js";
import type { MenuProps } from "./menu.js";
import { RadioGroup } from "./radio-group.js";

export type PaymentMethodStatus = "ok" | "expired" | "declined";

export interface PaymentMethodOwnProps {
  /** What `onValueChange` gets and the form sends: your own name for the method, never a number of it. */
  value: string;
  /** What it is: "Debit card", "Direct debit". */
  title: string;
  /** What tells it from others of its kind: "Ends in 4242". */
  detail?: string | undefined;
  /** A sign before the name, such as a PaymentMark. It is no part of what a screen reader reads. */
  mark?: ReactNode | undefined;
  /** What sets it apart, such as a Badge that says "Default". */
  badge?: ReactNode | undefined;
  /** What it costs on top, written as "+ €1.50". Below 0 it is a saving, and without a plus. */
  fee?: MoneyAmount | undefined;
  /** Whether it can be charged. It stays in the list and says what is wrong. Default `"ok"`. */
  status?: PaymentMethodStatus | undefined;
  /** What is wrong and what to do about it, for an expired or a declined one. Default "Expired" or "Declined". */
  message?: ReactNode | undefined;
  /** It can't be chosen. Say why in `reason`. Default `false`. */
  disabled?: boolean | undefined;
  /** Why it can't be: "Only up to €500". It shows while the method is disabled. */
  reason?: ReactNode | undefined;
  /** PaymentMethodActions, and PaymentMethodPanel after it. */
  children?: ReactNode | undefined;
}

export interface PaymentMethodPickerLabels {
  /** The name of the choice, for a screen reader. Default "Payment method". */
  name: string;
  /** What a method costs on top. Default "+ €1.50". */
  fee: (amount: string) => string;
  /** Default "Expired". */
  expired: string;
  /** Default "Declined". */
  declined: string;
  /** The name of a radio button. Default "Debit card, Ends in 4242, Expired". */
  method: (method: {
    title: string;
    detail: string | undefined;
    status: string | undefined;
    fee: string | undefined;
  }) => string;
  /** The name of a method's menu button. Default "Options for Debit card, Ends in 4242". */
  actions: (method: string) => string;
  /** Default "Show all 8 ways to pay". */
  showAll: (count: number) => string;
}

const defaultLabels: PaymentMethodPickerLabels = {
  name: "Payment method",
  fee: (amount) => `+ ${amount}`,
  expired: "Expired",
  declined: "Declined",
  method: ({ title, detail, status, fee }) =>
    [title, detail, status, fee].filter(Boolean).join(", "),
  actions: (method) => `Options for ${method}`,
  showAll: (count) => `Show all ${count} ways to pay`,
};

export interface PaymentMethodPickerOwnProps extends Pick<MoneySettings, "currency"> {
  /** The chosen method, when you hold it. `null` is none. */
  value?: string | null | undefined;
  /** The one at the start, and after a form's reset. Default `null`: nothing is chosen for people. */
  defaultValue?: string | null | undefined;
  /** Called with what people choose. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Frames of their own, or rows in one. Default `"cards"`. */
  variant?: "cards" | "rows" | undefined;
  /** The room inside, and the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** How many show at first. The rest is behind a button, but never what is chosen. Default `5`. */
  limit?: number | undefined;
  /** The name in the form's data. */
  name?: string | undefined;
  /** Whether the form needs a choice. Default `false`. */
  required?: boolean | undefined;
  /** Takes all of it out of use, such as while you charge. Default `false`. */
  disabled?: boolean | undefined;
  /** The language of the fees. Default: MoneyProvider's, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<PaymentMethodPickerLabels> | undefined;
  /** PaymentMethods, the saved ones first. */
  children?: ReactNode | undefined;
}

export type PaymentMethodPickerProps = PaymentMethodPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof PaymentMethodPickerOwnProps>;

interface Shared {
  variant: "cards" | "rows";
  size: "sm" | "md";
  /** What shows as chosen. */
  current: string | null;
  /** There is one method only, and nothing to choose. */
  isOnly: boolean;
  folded: readonly string[];
  money: UseMoneyReturn;
  words: PaymentMethodPickerLabels;
  announce: (text: string) => void;
  /** Gives the focus a place when what had it has gone. */
  rescue: () => void;
}

const PickerContext = createContext<Shared | null>(null);
/** The whole is out of use, by itself or by its Field. */
const OutContext = createContext(false);
const MethodContext = createContext<{ name: string; isOpen: boolean } | null>(null);

function usePicker(part: string): Shared {
  const shared = useContext(PickerContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must stand inside PaymentMethodPicker.`);
  return shared;
}

function useMethod(part: string) {
  const method = useContext(MethodContext);
  if (!method) throw new Error(`Glowyx UI: ${part} must stand inside PaymentMethod.`);
  return method;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** `isDefault && <Badge />` is false for all others. */
const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/**
 * The methods among the children, so that a server knows already whether there is a choice at all.
 * `null` stands for a component of the page's own, which can't be looked into.
 */
function methodsIn(children: ReactNode): (PaymentMethodOwnProps | null)[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const type = typeOf(child);
    if (type === PaymentMethod) return [child.props as PaymentMethodOwnProps];
    const isAround = type === Fragment || typeof type === "string";
    return isAround ? methodsIn((child.props as { children?: ReactNode }).children) : [null];
  });
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfMissing(value: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: PaymentMethodPicker has no method "${value}", which is its value. Nothing shows as chosen. Choose another, or pass null.`,
  );
}

/** How long the panels move, and a little more. */
const MOVING = 400;

/** The panel above closes while the one below opens, which would carry the pressed row out of sight. */
function keepInView(find: () => Element | null | undefined, root: Element) {
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    find()?.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
  observer.observe(root);
  setTimeout(() => observer.disconnect(), MOVING);
}

const lists = { cards: "gap-(--glowyx-payment-method-picker-gap,--spacing(3))", rows: "gap-0" };

/**
 * How to pay: saved cards, a new one, a bank, a wallet, later. It holds which one is chosen and nothing
 * else: what is typed into the fields of a method is yours, or your payment provider's.
 */
export const PaymentMethodPicker = forwardRef<HTMLDivElement, PaymentMethodPickerProps>(
  function PaymentMethodPicker(
    {
      value: givenValue,
      defaultValue = null,
      onValueChange,
      variant = "cards",
      size = "md",
      limit = 5,
      name,
      required,
      disabled = false,
      currency,
      locale,
      labels,
      className,
      children,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    forwardedRef,
  ) {
    const money = useMoney({ currency, locale }, "PaymentMethodPicker");
    const words = { ...defaultLabels, ...labels };
    const { key, ref } = useFormReset(forwardedRef);
    const [value, setValue] = useResetValue(key, givenValue, defaultValue);
    const root = useRef<HTMLDivElement>(null);
    const mergedRef = useMergedRefs(root, ref);
    const { announce, region } = useAnnounce();

    const list = methodsIn(children);
    const values = list.flatMap((method) => (method ? [method.value] : []));
    const only = list.length === 1 ? list[0] : null;

    const isMissing =
      value !== null && list.length > 0 && !list.includes(null) && !values.includes(value);
    useEffect(() => {
      if (isMissing && value !== null) warnOfMissing(value);
    }, [isMissing, value]);

    // What was chosen once stays in sight, or the list would jump under the next press.
    const [seen, setSeen] = useState<readonly string[]>([]);
    if (value !== null && !seen.includes(value)) setSeen([...seen, value]);
    const [isAll, setIsAll] = useState(false);
    const rest = isAll
      ? []
      : values.slice(limit).filter((each) => each !== value && !seen.includes(each));
    // A button in place of a single one would save no room.
    const folded = rest.length > 1 ? rest : [];

    const radios = () => [
      ...(root.current?.querySelectorAll<HTMLElement>("[role=radio][data-payment-method]") ?? []),
    ];
    const chosen = () => radios().find((radio) => radio.hasAttribute("data-checked"));
    const find = () =>
      chosen() ??
      radios().find((radio) => !radio.hasAttribute("data-disabled")) ??
      root.current?.querySelector<HTMLElement>("button");
    useFocusHandover(root, values.join("\n"), find);
    const rescue = useStableCallback(() => {
      const { activeElement, body } = root.current?.ownerDocument ?? {};
      if (!activeElement || activeElement === body) find()?.focus();
    });

    const names = ariaLabelledBy
      ? { "aria-labelledby": ariaLabelledBy }
      : { "aria-label": ariaLabel ?? words.name };

    return (
      <PickerContext.Provider
        value={{
          current: only ? only.value : value,
          isOnly: only !== null,
          folded,
          variant,
          size,
          money,
          words,
          announce,
          rescue,
        }}
      >
        <div
          ref={mergedRef}
          data-slot="payment-method-picker"
          data-variant={variant}
          data-size={size}
          className={cn("relative flex w-full min-w-0 flex-col gap-3 text-foreground", className)}
          {...props}
        >
          {only ? (
            <FormValue
              value={only.value}
              name={name}
              disabled={disabled || only.disabled}
              focusRef={root}
            >
              {(field) => (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
                <div
                  role="group"
                  {...names}
                  {...(!ariaLabelledBy &&
                    field["aria-labelledby"] && { "aria-labelledby": field["aria-labelledby"] })}
                  aria-describedby={
                    [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") ||
                    undefined
                  }
                  data-slot="payment-method-picker-only"
                  data-disabled={field.disabled ? "" : undefined}
                  className="min-w-0"
                  onFocus={field.onFocus}
                  onBlur={field.onBlur}
                >
                  <OutContext.Provider value={field.disabled}>
                    <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>
                  </OutContext.Provider>
                </div>
              )}
            </FormValue>
          ) : (
            <RadioGroup<string | null>
              // The label of a Field goes before the name, but not before undefined.
              {...names}
              {...(ariaDescribedBy && { "aria-describedby": ariaDescribedBy })}
              name={name}
              required={required}
              disabled={disabled}
              value={value}
              onValueChange={(next) => {
                if (next === null) return;
                if (root.current) {
                  keepInView(
                    () => chosen()?.parentElement?.querySelector("[data-slot=payment-method-head]"),
                    root.current,
                  );
                }
                setValue(next);
                onValueChange?.(next);
              }}
              className={cn("w-full", lists[variant])}
              render={(group, state) => (
                <OutContext.Provider value={state.disabled}>
                  <div {...group} />
                </OutContext.Provider>
              )}
            >
              {children}
            </RadioGroup>
          )}
          {folded.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => {
                flushSync(() => setIsAll(true));
                radios()
                  .find((radio) => radio.dataset.paymentMethod === folded[0])
                  ?.focus();
              }}
            >
              {words.showAll(list.length)}
            </Button>
          )}
          {region}
        </div>
      </PickerContext.Provider>
    );
  },
);

const cardClasses = [
  // Its foot is in the row, so that a panel fills the frame from edge to edge.
  "overflow-clip pb-0",
  // The radio button stands beside the title, whether or not there are more lines.
  "not-has-[>[data-slot=choice-card-description]]:items-start not-has-[>[data-slot=choice-card-description]]:*:row-end-auto",
  // What can't be had stays readable, and so does its mark, which may hold letters.
  "has-[>[data-disabled]]:text-muted-foreground [&:has(>[data-disabled])>[data-slot]:not([role=radio])]:opacity-100!",
].join(" ");

/** One frame out of several rows, with one line between them. The chosen one's border lies on top. */
const rowClasses =
  "[[data-slot=choice-card]+&]:-mt-px [[data-slot=choice-card]+&]:rounded-t-none [[data-slot=choice-card]+&]:after:rounded-t-none [&:has(+[data-slot=choice-card])]:rounded-b-none [&:has(+[data-slot=choice-card])]:after:rounded-b-none has-[>[data-checked]]:z-1";

/** The arrows of the radio group would choose another method from a field or a menu in one. */
function keepArrows(event: KeyboardEvent) {
  if (event.key.startsWith("Arrow")) event.stopPropagation();
}

export type PaymentMethodProps = PaymentMethodOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof PaymentMethodOwnProps>;

/**
 * One way to pay. `className` and `style` are its frame's, and every other prop goes to the radio
 * button. The only method there is has no radio button, and its frame takes them all.
 */
export const PaymentMethod = forwardRef<HTMLElement, PaymentMethodProps>(function PaymentMethod(
  {
    value,
    title,
    detail,
    mark,
    badge,
    fee,
    status = "ok",
    message,
    disabled = false,
    reason,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const { current, isOnly, folded, variant, size, money, words, announce } =
    usePicker("PaymentMethod");
  const line = useRef<HTMLElement>(null);
  const isWrong = status !== "ok";
  const amount = Number(fee ?? 0);
  const cost =
    fee === undefined || amount === 0
      ? undefined
      : amount < 0
        ? money.format(fee)
        : words.fee(money.format(fee));
  const plain = words.method({ title, detail, status: undefined, fee: undefined });
  const full = words.method({
    title,
    detail,
    status: isWrong ? words[status] : undefined,
    fee: cost,
  });
  const says = isWrong ? (isThere(message) ? message : words[status]) : undefined;

  /** What was wrong the last time. A refusal comes while the focus is at the button that pays. */
  const heard = useRef<string | null>(null);
  useEffect(() => {
    const now = isWrong ? `${full}. ${line.current?.textContent ?? ""}` : "";
    if (now && heard.current !== null && heard.current !== now) announce(now);
    heard.current = now;
  });

  if (folded.includes(value)) return null;

  const isSmall = size === "sm";
  const why = disabled ? reason : undefined;
  const body = (
    <>
      <div
        data-slot="payment-method-main"
        // Where large text leaves no room for the words beside the mark, they go below it.
        className={cn(
          "col-start-2 col-end-5 flex min-w-0 flex-wrap gap-x-3",
          isSmall ? "pb-3" : "pb-4",
        )}
      >
        {isThere(mark) && (
          <span
            data-slot="payment-method-mark"
            aria-hidden="true"
            // On the first line, however high it is.
            className="flex h-lh shrink-0 items-center [[data-slot=choice-card]:has(>[data-disabled])_&>*]:opacity-70"
          >
            {mark}
          </span>
        )}
        <div data-slot="payment-method-body" className="min-w-0 flex-1 basis-24">
          <div
            data-slot="payment-method-head"
            // Where there is no room for both, the badge and the fee go below the name.
            className="flex min-w-0 scroll-my-6 flex-wrap justify-between gap-x-3 gap-y-1"
          >
            <ChoiceCardTitle className="flex-1 basis-16">{title}</ChoiceCardTitle>
            {(isThere(badge) || cost) && (
              <span
                data-slot="payment-method-aside"
                className="flex min-w-0 flex-wrap items-center gap-x-2 self-start"
              >
                {isThere(badge) && (
                  // A Badge keeps to one line, but not at the price of leaving the frame.
                  <ChoiceCardMeta className="ms-0 flex min-w-0 [&>*]:shrink [&>*]:whitespace-normal">
                    {badge}
                  </ChoiceCardMeta>
                )}
                {cost && (
                  <bdi
                    data-slot="payment-method-fee"
                    className="text-muted-foreground tabular-nums"
                    suppressHydrationWarning
                  >
                    {cost}
                  </bdi>
                )}
              </span>
            )}
          </div>
          {detail && (
            <div
              data-slot="payment-method-detail"
              // Such as the month in which a card runs out, which a server may write in other words.
              suppressHydrationWarning
              className="wrap-break-word text-muted-foreground tabular-nums"
            >
              {detail}
            </div>
          )}
          {(isThere(says) || isThere(why)) && (
            <ChoiceCardDescription
              render={<div />}
              className={cn("mt-1", isSmall ? "text-xs" : "text-[0.8125rem]")}
            >
              {isThere(says) && (
                // The state is in the radio button's name, so no "Error:" goes before it.
                <InlineMessage
                  ref={line}
                  tone="error"
                  toneLabel={null}
                  className={cn("text-destructive", isSmall && "text-xs leading-5")}
                >
                  {says}
                </InlineMessage>
              )}
              {isThere(why) && <div data-slot="payment-method-reason">{why}</div>}
            </ChoiceCardDescription>
          )}
        </div>
      </div>
      <MethodContext.Provider value={{ name: plain, isOpen: !disabled && value === current }}>
        {children}
      </MethodContext.Provider>
    </>
  );

  if (isOnly) {
    return (
      <div
        {...props}
        ref={ref as ForwardedRef<HTMLDivElement>}
        data-slot="payment-method"
        className={cn(
          choiceClasses.surface,
          choiceClasses.size[size],
          "in-data-disabled:text-muted-foreground grid cursor-auto grid-cols-[auto_auto_minmax(0,1fr)_fit-content(50%)_auto] items-start gap-0 overflow-clip pb-0",
          className,
        )}
        style={style}
      >
        {body}
      </div>
    );
  }
  return (
    <RadioCard
      ref={ref}
      aria-label={full}
      {...props}
      {...{ "data-payment-method": value }}
      value={value}
      size={size}
      disabled={disabled}
      className={cn(cardClasses, variant === "rows" && rowClasses, className)}
      style={style}
      suppressHydrationWarning
    >
      {body}
    </RadioCard>
  );
});

/** React 19 takes a boolean, and React 18 only a text. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

export interface PaymentMethodPanelOwnProps {
  /**
   * Keeps it in the page while another method is chosen, so that a half typed number is still there when
   * people come back, and a provider's frame doesn't load again. Default `true`.
   */
  keepMounted?: boolean | undefined;
  /** Your provider's fields in a PaymentFieldFrame, fields of your own, or a sentence on what comes next. */
  children?: ReactNode | undefined;
}

export type PaymentMethodPanelProps = PaymentMethodPanelOwnProps & FieldsetProps;

/**
 * What belongs to a method. It opens below it once that is chosen. While it is closed its fields can't
 * be reached, aren't checked and send nothing.
 */
export const PaymentMethodPanel = forwardRef<HTMLFieldSetElement, PaymentMethodPanelProps>(
  function PaymentMethodPanel({ keepMounted = true, className, disabled, ...props }, ref) {
    const { size } = usePicker("PaymentMethodPanel");
    const { name, isOpen } = useMethod("PaymentMethodPanel");
    const isOut = useContext(OutContext);
    const isSmall = size === "sm";
    return (
      <ChoiceCardMeta
        interactive
        render={<div />}
        className={cn(
          "col-span-full col-start-1 row-span-1 row-start-2 ms-0 min-w-0 text-start font-normal text-foreground",
          isSmall ? "-mx-3" : "-mx-4",
        )}
        onKeyDown={keepArrows}
      >
        <Collapsible open={isOpen}>
          <CollapsibleContent
            keepMounted={keepMounted}
            className="duration-200"
            {...(isOpen ? undefined : inert)}
          >
            <Fieldset
              ref={ref}
              aria-label={name}
              {...props}
              data-slot="payment-method-panel"
              disabled={disabled || isOut || !isOpen}
              className={cn(
                "border-border border-t bg-muted/60",
                isSmall ? "p-3" : "p-4",
                className,
              )}
            />
          </CollapsibleContent>
        </Collapsible>
      </ChoiceCardMeta>
    );
  },
);

export interface PaymentMethodActionsOwnProps extends Pick<MenuProps, "open" | "onOpenChange"> {
  /** The name of the button. Default "Options for Debit card, Ends in 4242". */
  "aria-label"?: string | undefined;
  /** MenuItems: to rename it, to make it the default, to remove it. */
  children?: ReactNode | undefined;
}

export type PaymentMethodActionsProps = PaymentMethodActionsOwnProps &
  Omit<ButtonProps, keyof PaymentMethodActionsOwnProps>;

/** A menu at the end of a saved method. Its props are those of the button that opens it. */
export const PaymentMethodActions = forwardRef<HTMLElement, PaymentMethodActionsProps>(
  function PaymentMethodActions({ open, onOpenChange, children, disabled, ...props }, ref) {
    const { words, rescue } = usePicker("PaymentMethodActions");
    const { name } = useMethod("PaymentMethodActions");
    const isOut = useContext(OutContext);
    /** Whether the focus is on the button or in its menu, which stands elsewhere in the page. */
    const hasFocus = useRef(false);
    useEffect(
      () => () => {
        // The method was removed from its own menu, and took the focus with it.
        if (hasFocus.current) rescue();
      },
      [rescue],
    );
    return (
      <ChoiceCardMeta
        interactive
        className="col-start-5 row-span-1 -my-1.5 ms-2"
        onKeyDown={keepArrows}
        onFocus={() => {
          hasFocus.current = true;
        }}
        onBlur={() => {
          hasFocus.current = false;
        }}
      >
        <LateMenu
          align="end"
          open={open}
          onOpenChange={onOpenChange}
          triggerRef={ref as ForwardedRef<HTMLButtonElement>}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={words.actions(name)}
              disabled={disabled || isOut}
              {...props}
            >
              <EllipsisIcon />
            </Button>
          }
        >
          {() => children}
        </LateMenu>
      </ChoiceCardMeta>
    );
  },
);
