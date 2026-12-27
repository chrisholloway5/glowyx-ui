"use client";

import { cn } from "cn";
import { PlusIcon, XIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, type UseMoneyReturn, useMoney } from "../../hooks/use-money.js";
import { type UseTodayOptions, useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { formatMoney, fromMinor, type MoneyAmount, toMinor } from "../../lib/money.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import {
  CheckboxCard,
  ChoiceCardDescription,
  ChoiceCardMeta,
  ChoiceCardTitle,
} from "./choice-card.js";
import { CurrencyInput } from "./currency-input.js";
import { Fieldset, FieldsetLegend, type FieldsetProps } from "./field.js";
import { InlineMessage } from "./inline-message.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { type PaymentKind, PaymentMark } from "./payment-mark.js";
import { Skeleton } from "./skeleton.js";

export type StoreCreditKind = "credit" | "gift-card" | "points";

/** Something that pays a part: a gift card, credit from a return, or points. */
export interface StoreCreditBalance {
  /** Your own name for it, which `value` and the form's data use. */
  id: string;
  /** What it is: "Gift card". */
  label: string;
  /** Sets the mark. Default `"credit"`. */
  kind?: StoreCreditKind | undefined;
  /** What is on it, in money. */
  balance: MoneyAmount;
  /** The currency of the balance, when it isn't the order's. It is shown then, and can't be used. */
  currency?: string | undefined;
  /** How many points the balance stands for. */
  points?: number | undefined;
  /** The last day it can be used, as "2027-05-03". */
  expires?: PlainDate | undefined;
  /** The end of a card's number, to tell it from another. */
  last4?: string | undefined;
  /** Whether it has a button that calls `onRemove`, as a card has that was added by its code. */
  removable?: boolean | undefined;
}

/** What is used of each source, by its `id`: `{ card: "37.90" }`. */
export type StoreCreditValue = Readonly<Record<string, string>>;

export interface StoreCreditLabels {
  /** The name of a card. Default "Gift card ending in 4242". */
  ending: (label: string, last4: string) => string;
  /** What points are worth. Default "1,250 points, €12.50". */
  points: (points: string, worth: string) => string;
  /** Default "until 3 May 2027". */
  until: (day: string) => string;
  /** What is left on a source in use. Default "€12.10 of €50.00 stay on it". */
  stays: (rest: string, balance: string) => string;
  /** Default "All of its €50.00 is used". */
  usedUp: (balance: string) => string;
  /** For one that is ticked while others pay it all. Default "Not needed, the others pay it all". */
  spare: string;
  /** Default "Nothing left on it". */
  empty: string;
  /** Default "Ran out on 3 May 2027". */
  expired: (day: string) => string;
  /** For another currency. Default "Only for orders in USD". */
  foreign: (currency: string) => string;
  /** Above the field for a part of it. Default "Amount to use". */
  amount: string;
  /** Below that field. Default "Up to €50.00". */
  most: (amount: string) => string;
  /** The name of the button on a card. Default "Remove Gift card ending in 4242". */
  remove: (name: string) => string;
  /** Default "Left to pay". */
  left: string;
  /** In its place once credit pays it all. Default "Nothing left to pay". */
  covered: string;
  /** Default "Your credit is loading". */
  loading: string;
  /** Default "Your credit could not be loaded." */
  failed: string;
  /** Default "Try again". */
  retry: string;
}

const defaultLabels: StoreCreditLabels = {
  ending: (label, last4) => `${label} ending in ${last4}`,
  points: (points, worth) => `${points} points, ${worth}`,
  until: (day) => `until ${day}`,
  stays: (rest, balance) => `${rest} of ${balance} stay on it`,
  usedUp: (balance) => `All of its ${balance} is used`,
  spare: "Not needed, the others pay it all",
  empty: "Nothing left on it",
  expired: (day) => `Ran out on ${day}`,
  foreign: (currency) => `Only for orders in ${currency}`,
  amount: "Amount to use",
  most: (amount) => `Up to ${amount}`,
  remove: (name) => `Remove ${name}`,
  left: "Left to pay",
  covered: "Nothing left to pay",
  loading: "Your credit is loading",
  failed: "Your credit could not be loaded.",
  retry: "Try again",
};

export interface StoreCreditOwnProps
  extends Pick<MoneySettings, "currency" | "locale">,
    Pick<UseTodayOptions, "now" | "timeZone"> {
  /** What there is to pay before any credit, with tax and delivery. */
  due: MoneyAmount;
  /** The gift cards, credit and points of this customer. */
  sources?: readonly StoreCreditBalance[] | undefined;
  /** What is used of each, when you keep it yourself. */
  value?: StoreCreditValue | undefined;
  /** What is used at the start, and after a form's reset. Default: nothing. */
  defaultValue?: StoreCreditValue | undefined;
  /**
   * Runs with what is used of each ticked source, after a choice, and once when `due` or `sources`
   * change it.
   */
  onValueChange?: ((value: StoreCreditValue) => void) | undefined;
  /** Lets people use only a part of each. Default `false`. */
  partial?: boolean | undefined;
  /** Runs for a press on the cross of a source that is `removable`: take it out of `sources`. */
  onRemove?: ((id: string) => void) | undefined;
  /** Whether the sources are here yet. Default `"ready"`. */
  status?: "ready" | "loading" | "error" | undefined;
  /** Asks for the sources again. With it an error has a button. */
  onRetry?: (() => void) | undefined;
  /** The title. Default "Use credit". */
  label?: ReactNode | undefined;
  /** Frames of their own, or rows in one. Default `"cards"`. */
  variant?: "cards" | "rows" | undefined;
  /** The room inside, and the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name in the form's data, which has `name[id]` for each source in use. */
  name?: string | undefined;
  /** Takes all of it out of use, such as while you charge. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<StoreCreditLabels> | undefined;
  /** A StoreCreditCode. A StoreCreditSource here places one source yourself; the others stand above. */
  children?: ReactNode | undefined;
}

export type StoreCreditProps = StoreCreditOwnProps & Omit<FieldsetProps, keyof StoreCreditOwnProps>;

/** How much of a source somebody wants to use, in cents. `null` is as much as is needed. */
type Wishes = ReadonlyMap<string, number | null>;

/** A source as it is drawn. */
interface Row {
  source: StoreCreditBalance;
  name: string;
  /** Its balance in cents, and 0 for one that can't be used. */
  cents: number;
  state: "ok" | "empty" | "expired" | "foreign";
  /** What is used of it. Undefined when it isn't ticked. */
  used: number | undefined;
}

interface Shared {
  rows: readonly Row[];
  /** What is left to pay, in cents. */
  left: number;
  currency: string;
  money: UseMoneyReturn;
  words: StoreCreditLabels;
  variant: "cards" | "rows";
  size: "sm" | "md";
  partial: boolean;
  disabled: boolean;
  choose: (id: string, wish: number | null | undefined) => void;
  remove: ((id: string) => void) | undefined;
  /** Ticks the next card that comes, or takes that back. */
  expect: (isExpected: boolean) => void;
}

const CreditContext = createContext<Shared | null>(null);

function useCredit(part: string): Shared {
  const shared = useContext(CreditContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must stand inside StoreCredit.`);
  return shared;
}

/** The code that ISO 4217 has for no currency: an open shop still shows its numbers. */
const NONE = "XXX";

/** What pays how much: the first of the list first, and never more than there is to pay. */
function share(rows: readonly Row[], wishes: Wishes, due: number): Map<string, number> {
  let left = due;
  const used = new Map<string, number>();
  for (const { source, cents, state } of rows) {
    const wish = wishes.get(source.id);
    if (wish === undefined || state !== "ok") continue;
    const amount = Math.min(wish ?? cents, cents, left);
    used.set(source.id, amount);
    left -= amount;
  }
  return used;
}

const entry = (value: StoreCreditValue, id: string) =>
  Object.hasOwn(value, id) ? value[id] : undefined;

/** The same amounts, whatever the order and however they are written: "5" is "5.00". */
function isSame(a: StoreCreditValue, b: StoreCreditValue): boolean {
  const ids = Object.keys(a);
  return (
    ids.length === Object.keys(b).length &&
    ids.every((id) => Object.hasOwn(b, id) && Number(a[id]) === Number(b[id]))
  );
}

/** The sources that a StoreCreditSource among the children places. */
function placedIn(children: ReactNode): string[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const type = typeOf(child);
    if (type === StoreCreditSource) return [(child.props as StoreCreditSourceOwnProps).value];
    const isAround = type === Fragment || typeof type === "string";
    return isAround ? placedIn((child.props as { children?: ReactNode }).children) : [];
  });
}

const nothing: StoreCreditValue = {};
const noSources: readonly StoreCreditBalance[] = [];
const lists = { cards: "gap-(--glowyx-store-credit-gap,--spacing(3))", rows: "gap-0" };

/**
 * Pays a part of an order with gift cards, credit and points. The total stays what it is, and so do
 * tax and free delivery: what is used here is a payment and no discount.
 */
export const StoreCredit = forwardRef<HTMLFieldSetElement, StoreCreditProps>(function StoreCredit(
  {
    due,
    sources = noSources,
    value: givenValue,
    defaultValue = nothing,
    onValueChange,
    partial = false,
    onRemove,
    status = "ready",
    onRetry,
    label = "Use credit",
    variant = "cards",
    size = "md",
    name,
    disabled = false,
    labels,
    currency: ownCurrency,
    locale: ownLocale,
    now,
    timeZone,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const money = useMoney({ currency: ownCurrency, locale: ownLocale }, "StoreCredit");
  const currency = money.currency ?? NONE;
  const today = useToday({ now, timeZone });
  const { key, ref: resetRef } = useFormReset(forwardedRef);
  const root = useRef<HTMLFieldSetElement>(null);
  const ref = useMergedRefs(root, resetRef);
  const [value, setValue] = useResetValue(key, givenValue, defaultValue, isSame);
  const { announce, region } = useAnnounce();
  const isReady = status === "ready";

  const dueCents = Math.max(0, toMinor(due, currency));
  const all = sources.map((source): Row => {
    const isForeign = source.currency !== undefined && source.currency !== currency;
    const cents = isForeign ? 0 : Math.max(0, toMinor(source.balance, currency));
    const isOver = source.expires !== undefined && today != null && source.expires < today;
    return {
      source,
      name: source.last4 ? words.ending(source.label, source.last4) : source.label,
      cents,
      state: isForeign ? "foreign" : isOver ? "expired" : cents === 0 ? "empty" : "ok",
      used: undefined,
    };
  });
  // The one that runs out first pays first. Sorting keeps the given order of equal ones.
  const inTurn = [...all].sort((a, b) => {
    const [first, second] = [a.source.expires ?? "9999", b.source.expires ?? "9999"];
    return first < second ? -1 : first > second ? 1 : 0;
  });
  const amounts = (wishes: Wishes): StoreCreditValue =>
    Object.fromEntries(
      [...share(inTurn, wishes, dueCents)].map(([id, cents]) => [id, fromMinor(cents, currency)]),
    );

  /** An amount that covers what is due, or empties the source, stands for as much as is needed. */
  const read = (from: StoreCreditValue): Wishes => {
    let left = dueCents;
    const wishes = new Map<string, number | null>();
    for (const { source, cents, state } of inTurn) {
      const text = entry(from, source.id);
      if (text === undefined || state !== "ok") continue;
      const wish = Math.max(0, toMinor(text, currency));
      const most = Math.min(cents, left);
      wishes.set(source.id, wish > 0 && wish < most ? wish : null);
      left -= Math.min(wish, most);
    }
    return wishes;
  };

  // An amount alone doesn't tell what was meant, once a cheaper cart has made it smaller. So the wish
  // is kept beside the value, for as long as that is the value that came of it.
  const [kept, setKept] = useState<{ value: StoreCreditValue; wishes: Wishes } | null>(null);
  let wishes: Wishes = kept?.wishes ?? new Map();
  if (isReady && !(kept && isSame(kept.value, value))) {
    const would = kept ? amounts(kept.wishes) : nothing;
    const isKnown = (id: string) =>
      [kept?.value ?? nothing, would].some(
        (known) =>
          entry(known, id) !== undefined && Number(entry(known, id)) === Number(entry(value, id)),
      );
    wishes = new Map(
      [...read(value)].map(([id, wish]) => [
        id,
        kept?.wishes.has(id) && isKnown(id) ? (kept.wishes.get(id) ?? null) : wish,
      ]),
    );
    setKept({ value, wishes });
  }

  const used = share(inTurn, wishes, dueCents);
  const rows = all.map((row) => ({ ...row, used: used.get(row.source.id) }));
  const left = dueCents - [...used.values()].reduce((sum, cents) => sum + cents, 0);

  const commit = (next: Wishes) => {
    const nextValue = amounts(next);
    setKept({ value: nextValue, wishes: next });
    setValue(nextValue);
    onValueChange?.(nextValue);
  };

  /** Another total or another balance changes what is used. Said once, also to one who doesn't follow. */
  const told = useRef("");
  const shown = amounts(wishes);
  const shownKey = JSON.stringify(shown);
  const follow = useStableCallback(() => {
    if (!isReady || isSame(shown, value)) {
      told.current = "";
    } else if (told.current !== shownKey) {
      told.current = shownKey;
      commit(wishes);
    }
  });
  const valueKey = JSON.stringify(value);
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
  useEffect(follow, [isReady, shownKey, valueKey, follow]);

  const heard = useRef<string | null>(null);
  const leftText =
    left > 0 ? `${words.left}: ${money.format(fromMinor(left, currency))}` : words.covered;
  const sayLeft = useStableCallback(() => {
    if (!isReady) return;
    if (heard.current !== null && heard.current !== leftText) announce(leftText);
    heard.current = leftText;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
  useEffect(sayLeft, [isReady, leftText, sayLeft]);

  /** The sources there were when somebody sent a code. The card that comes after them is theirs. */
  const before = useRef<readonly string[] | null>(null);
  const ids = sources.map(({ id }) => id);
  const idsKey = ids.join("\n");
  const adopt = useStableCallback(() => {
    const known = before.current;
    const card = rows.find(
      ({ source, state }) =>
        known && source.kind === "gift-card" && state === "ok" && !known.includes(source.id),
    );
    if (!card) return;
    before.current = null;
    if (card.used === undefined) commit(new Map(wishes).set(card.source.id, null));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
  useEffect(adopt, [idsKey, adopt]);

  const removed = useRef(0);
  useFocusHandover(root, `${status}\n${idsKey}`, () => {
    const boxes = [
      ...(root.current?.querySelectorAll<HTMLElement>(
        "[data-slot=choice-card-control]:not([data-disabled])",
      ) ?? []),
    ];
    return (
      boxes[Math.min(removed.current, boxes.length - 1)] ??
      root.current?.querySelector<HTMLElement>("[data-slot=store-credit-code] :is(button,input)")
    );
  });

  const choose = useStableCallback((id: string, wish: number | null | undefined) => {
    const next = new Map(wishes);
    if (wish === undefined) next.delete(id);
    else next.set(id, wish);
    commit(next);
  });
  const remove = useStableCallback((id: string) => {
    const usable = rows.filter(({ state }) => state === "ok");
    removed.current = Math.max(
      0,
      usable.findIndex(({ source }) => source.id === id),
    );
    onRemove?.(id);
  });
  const expect = useStableCallback((isExpected: boolean) => {
    before.current = isExpected ? ids : null;
  });

  const placed = placedIn(children);
  const others = rows.filter(({ source }) => !placed.includes(source.id));
  if (isReady && rows.length === 0 && Children.count(children) === 0) return null;

  return (
    <CreditContext.Provider
      value={{
        rows,
        left,
        currency,
        money,
        words,
        variant,
        size,
        partial,
        disabled,
        choose,
        remove: onRemove && remove,
        expect,
      }}
    >
      <Fieldset
        key={key}
        data-slot="store-credit"
        data-status={status}
        aria-busy={status === "loading" || undefined}
        className={cn(
          "relative m-0 w-full border-0 p-0 text-foreground",
          size === "sm" ? "text-[0.8125rem]/5" : "text-sm",
          className,
        )}
        {...props}
        ref={ref}
      >
        <FieldsetLegend>{label}</FieldsetLegend>
        {status === "loading" && (
          <>
            <span data-slot="store-credit-loading" className="sr-only">
              {words.loading}
            </span>
            <Skeleton className={cn("rounded-lg", size === "sm" ? "h-16" : "h-19")} />
            <Skeleton className="h-5 w-40 max-w-full" />
          </>
        )}
        {status === "error" && (
          <div
            data-slot="store-credit-error"
            className="flex flex-wrap items-center gap-x-3 gap-y-2"
          >
            <InlineMessage tone="error" live="polite">
              {words.failed}
            </InlineMessage>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                {words.retry}
              </Button>
            )}
          </div>
        )}
        {isReady && (
          <>
            {others.length > 0 && (
              <div data-slot="store-credit-list" className={cn("flex flex-col", lists[variant])}>
                {others.map(({ source }) => (
                  <StoreCreditSource key={source.id} value={source.id} />
                ))}
              </div>
            )}
            {children}
            <p
              data-slot="store-credit-left"
              className="m-0 flex flex-wrap items-baseline justify-between gap-x-4 border-border border-t pt-3 font-semibold"
            >
              {left > 0 ? (
                <>
                  <span data-slot="store-credit-left-label">{words.left}</span>{" "}
                  <bdi
                    data-slot="store-credit-left-amount"
                    className="ms-auto tabular-nums"
                    suppressHydrationWarning
                  >
                    {money.format(fromMinor(left, currency))}
                  </bdi>
                </>
              ) : (
                words.covered
              )}
            </p>
            {name !== undefined &&
              !disabled &&
              Object.entries(shown).map(
                ([id, amount]) =>
                  Number(amount) > 0 && (
                    <input
                      key={id}
                      type="hidden"
                      data-unseen=""
                      name={`${name}[${id}]`}
                      value={amount}
                    />
                  ),
              )}
          </>
        )}
        {region}
      </Fieldset>
    </CreditContext.Provider>
  );
});

const marks: Record<StoreCreditKind, PaymentKind> = {
  credit: "wallet",
  "gift-card": "gift-card",
  points: "coin",
};

/** One frame out of several rows, with one line between them. The ticked one's border lies on top. */
const rowClasses =
  "[[data-slot=choice-card]+&]:-mt-px [[data-slot=choice-card]+&]:rounded-t-none [[data-slot=choice-card]+&]:after:rounded-t-none [&:has(+[data-slot=choice-card])]:rounded-b-none [&:has(+[data-slot=choice-card])]:after:rounded-b-none has-[>[data-checked]]:z-1";

const cardClasses = [
  // The checkbox stands beside the title, however many lines there are.
  "not-has-[>[data-slot=choice-card-description]]:items-start not-has-[>[data-slot=choice-card-description]]:*:row-end-auto",
  // What can't be used stays readable: it says why.
  "has-[>[data-disabled]]:text-muted-foreground [&:has(>[data-disabled])>[data-slot]:not([role=checkbox])]:opacity-100!",
].join(" ");

export interface StoreCreditSourceOwnProps {
  /** The `id` of the source. One that `sources` doesn't have draws nothing. */
  value: string;
  /** Lets people use only a part of it. Default: what StoreCredit says. */
  partial?: boolean | undefined;
}

export type StoreCreditSourceProps = StoreCreditSourceOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof StoreCreditSourceOwnProps | "children">;

/**
 * One source, for a place of your own among the children of StoreCredit. `className` and `style` are
 * its frame's, and every other prop goes to the checkbox.
 */
export const StoreCreditSource = forwardRef<HTMLElement, StoreCreditSourceProps>(
  function StoreCreditSource({ value, partial: ownPartial, className, ...props }, ref) {
    const credit = useCredit("StoreCreditSource");
    const { money, words, size, left, currency } = credit;
    const nameId = useId();
    const row = credit.rows.find(({ source }) => source.id === value);
    if (!row) return null;

    const { source, name, cents, state, used } = row;
    const isSmall = size === "sm";
    const day = source.expires && formatDate(source.expires, { locale: money.locale });
    const write = (amount: number) => money.format(fromMinor(amount, currency));
    const balance =
      state === "foreign"
        ? formatMoney(source.balance, { currency: source.currency ?? NONE, locale: money.locale })
        : write(cents);
    const worth =
      source.points === undefined
        ? balance
        : words.points(new Intl.NumberFormat(money.locale).format(source.points), balance);
    const why =
      state === "expired"
        ? words.expired(day ?? "")
        : state === "foreign"
          ? words.foreign(source.currency ?? "")
          : words.empty;
    const says =
      state !== "ok"
        ? [state !== "empty" && worth, why]
        : [
            used === undefined
              ? worth
              : used === 0
                ? words.spare
                : used < cents
                  ? words.stays(write(cents - used), balance)
                  : words.usedUp(balance),
            day && words.until(day),
          ];
    const isPartial = (ownPartial ?? credit.partial) && used !== undefined && !credit.disabled;

    return (
      <CheckboxCard
        {...props}
        ref={ref}
        size={size}
        checked={used !== undefined}
        disabled={credit.disabled || state !== "ok"}
        onCheckedChange={(checked) => credit.choose(value, checked ? null : undefined)}
        className={cn(cardClasses, credit.variant === "rows" && rowClasses, className)}
      >
        <span
          data-slot="store-credit-mark"
          aria-hidden="true"
          className="col-start-2 row-start-1 me-3 flex h-lh items-center"
        >
          <PaymentMark kind={marks[source.kind ?? "credit"]} size="sm" />
        </span>
        <div data-slot="store-credit-body" className="col-start-3 col-end-5 min-w-0">
          <div
            data-slot="store-credit-head"
            className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3"
          >
            <ChoiceCardTitle className="flex-1 basis-32">
              <span id={nameId} data-slot="store-credit-name">
                {name}
              </span>
            </ChoiceCardTitle>
            {used !== undefined && used > 0 && (
              <ChoiceCardMeta className="ms-auto whitespace-nowrap tabular-nums">
                <bdi data-slot="store-credit-used" suppressHydrationWarning>
                  {money.format(`-${fromMinor(used, currency)}`)}
                </bdi>
              </ChoiceCardMeta>
            )}
          </div>
          <ChoiceCardDescription className="block tabular-nums" suppressHydrationWarning>
            {says.filter(Boolean).join(" · ")}
          </ChoiceCardDescription>
          {isPartial && (
            <PartField
              id={value}
              nameId={nameId}
              used={fromMinor(used, currency)}
              most={write(Math.min(cents, used + left))}
              isSmall={isSmall}
            />
          )}
        </div>
        {source.removable && credit.remove && (
          <Button
            data-slot="store-credit-remove"
            variant="ghost"
            size="icon-xs"
            aria-label={words.remove(name)}
            disabled={credit.disabled}
            className="col-start-5 row-start-1 ms-2 -me-1.5 rounded-full text-muted-foreground"
            onClick={() => credit.remove?.(value)}
          >
            <XIcon />
          </Button>
        )}
      </CheckboxCard>
    );
  },
);

/** The amount of one source. What is typed stays as it is until the field is left. */
function PartField({
  id,
  nameId,
  used,
  most,
  isSmall,
}: {
  id: string;
  nameId: string;
  used: string;
  most: string;
  isSmall: boolean;
}) {
  const { choose, currency, money, words } = useCredit("StoreCreditSource");
  const fieldId = useId();
  const [draft, setDraft] = useState<string | null | undefined>(undefined);
  /** Without an amount there is no part, so it goes back to as much as is needed. */
  const settle = () => {
    if (draft !== undefined && !(Number(draft) > 0)) choose(id, null);
    setDraft(undefined);
  };
  return (
    // A press beside the field is none on the card.
    <ChoiceCardMeta
      interactive
      render={<div />}
      className="ms-0 mt-3 flex flex-col gap-1.5 text-start font-normal"
    >
      <Label id={`${fieldId}-label`} htmlFor={fieldId}>
        {words.amount}
      </Label>
      <CurrencyInput
        id={fieldId}
        size={isSmall ? "sm" : "md"}
        className="max-w-48"
        currency={currency}
        locale={money.locale}
        aria-labelledby={`${fieldId}-label ${nameId}`}
        aria-describedby={`${fieldId}-most`}
        value={draft === undefined ? used : draft}
        onValueChange={(next) => {
          setDraft(next);
          choose(id, Math.max(0, toMinor(next ?? 0, currency)));
        }}
        onBlur={settle}
        onKeyDown={(event) => {
          // Enter would send the form around it, and with it the order.
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          settle();
        }}
      />
      <span
        id={`${fieldId}-most`}
        data-slot="store-credit-most"
        className="text-[0.8125rem]/5 text-muted-foreground tabular-nums"
        suppressHydrationWarning
      >
        {words.most(most)}
      </span>
    </ChoiceCardMeta>
  );
}

/** What `onAdd` answers: nothing when the card is there, or why it isn't. */
// biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing accepts the code.
export type StoreCreditAnswer = void | undefined | { error?: ReactNode | undefined };

export interface StoreCreditCodeLabels {
  /** The button that opens the field. Default "Add a gift card". */
  open: string;
  /** Above the field. Default "Gift card code". */
  code: string;
  /** Default "PIN". */
  pin: string;
  /** Default "Add". */
  add: string;
  /** For Add with an empty field. Default "Enter the code first." */
  empty: string;
  /** The same with `withPin`. Default "Enter the code and the PIN." */
  emptyPin: string;
  /** For a refusal without a reason. Default "This code is not known. Check the spelling." */
  unknown: string;
  /** When `onAdd` throws. Default "Could not check the code. Try again." */
  failed: string;
  /** What a screen reader reads then. Default "Gift card added". */
  added: string;
}

const codeLabels: StoreCreditCodeLabels = {
  open: "Add a gift card",
  code: "Gift card code",
  pin: "PIN",
  add: "Add",
  empty: "Enter the code first.",
  emptyPin: "Enter the code and the PIN.",
  unknown: "This code is not known. Check the spelling.",
  failed: "Could not check the code. Try again.",
  added: "Gift card added",
};

export interface StoreCreditCodeOwnProps {
  /**
   * Checks a code and adds the card to `sources`, where it is ticked at once. Return the promise of your
   * request. It resolves with nothing when the card is added, or with `{ error: "This card is empty" }`,
   * where an empty text says that the code isn't known.
   */
  onAdd: (code: string, pin: string) => StoreCreditAnswer | Promise<StoreCreditAnswer>;
  /** Runs with what `onAdd` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** Asks for the card's PIN too. Default `false`. */
  withPin?: boolean | undefined;
  /** A code to begin with, from the link in a mail. The field is open then, and nothing is sent. */
  defaultCode?: string | undefined;
  /** Whether the field shows from the start. Default `false`, or `true` with a `defaultCode`. */
  defaultOpen?: boolean | undefined;
  /** What is wrong with the code in the field, when you keep it yourself. */
  error?: ReactNode | undefined;
  /** Tidies a code before it is sent. Default: takes out spaces and dashes. */
  normalize?: ((text: string) => string) | undefined;
  /** The words, for another language. */
  labels?: Partial<StoreCreditCodeLabels> | undefined;
}

export type StoreCreditCodeProps = StoreCreditCodeOwnProps &
  Omit<PartProps<"div">, keyof StoreCreditCodeOwnProps | "children">;

/** Every dash there is, since a mail may have made a long one out of a short one. */
const withoutGaps = (text: string) => text.replace(/[\s\p{Pd}]+/gu, "");

/** Adds a gift card by its code. It has no `name`, and Enter never sends the form around it. */
export const StoreCreditCode = forwardRef<HTMLDivElement, StoreCreditCodeProps>(
  function StoreCreditCode(
    {
      onAdd,
      onError,
      withPin = false,
      defaultCode = "",
      defaultOpen = defaultCode !== "",
      error: givenError,
      normalize = withoutGaps,
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const { disabled, size, expect } = useCredit("StoreCreditCode");
    const words = { ...codeLabels, ...labels };
    const [open, setOpen] = useState(defaultOpen);
    const [code, setCode] = useState(defaultCode);
    const [pin, setPin] = useState("");
    const [ownError, setError] = useState<ReactNode>(null);
    const error = givenError ?? ownError;
    const [pending, setPending] = useState(false);
    const spins = useSteadyPending(pending, { delay: 150 });
    const { announce, region } = useAnnounce({ delay: 300 });
    const id = useId();
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);
    const field = useRef<HTMLInputElement>(null);
    const pinField = useRef<HTMLInputElement>(null);
    const hasError = error != null && error !== false && error !== "";

    // Known at once and not after a render, so that two presses in a row send one code.
    const isBusy = useRef(false);
    async function add() {
      if (isBusy.current || disabled) return;
      const tidy = normalize(code);
      const tidyPin = pin.trim();
      if (!tidy || (withPin && !tidyPin)) {
        setError(withPin ? words.emptyPin : words.empty);
        (tidy ? pinField : field).current?.focus();
        return;
      }
      isBusy.current = true;
      setError(null);
      setPending(true);
      expect(true);
      try {
        const refusal = (await onAdd(tidy, tidyPin))?.error;
        if (refusal != null && refusal !== false) {
          expect(false);
          setError(refusal === "" ? words.unknown : refusal);
        } else {
          setCode("");
          setPin("");
          setOpen(false);
          announce(words.added);
        }
      } catch (reason) {
        expect(false);
        setError(words.failed);
        if (onError) onError(reason);
        else console.error(reason);
      } finally {
        isBusy.current = false;
        setPending(false);
      }
    }

    useFocusHandover(root, open, () => root.current?.querySelector<HTMLElement>("button"));
    // Not the handover's: Safari gives no focus to a button that is clicked.
    const wantsFocus = useRef(false);
    useIsomorphicLayoutEffect(() => {
      if (open && wantsFocus.current) field.current?.focus();
      wantsFocus.current = false;
    }, [open]);

    const shared = {
      size,
      disabled,
      autoComplete: "off",
      autoCapitalize: "off",
      autoCorrect: "off",
      spellCheck: false,
      enterKeyHint: "go",
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${id}-error` : undefined,
    } as const;

    return usePart(
      "div",
      "store-credit-code",
      "flex min-w-0 flex-col items-start gap-1.5",
      {
        ...props,
        children: (
          <>
            {open ? (
              // biome-ignore lint/a11y/noStaticElementInteractions: it only listens to the Enter key of its fields
              <div
                data-slot="store-credit-code-fields"
                className="flex w-full flex-wrap items-end gap-2"
                onKeyDown={(event) => {
                  // Enter also ends a word in a Japanese keyboard, and presses a button by itself.
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  if (!(event.target instanceof HTMLInputElement)) return;
                  event.preventDefault();
                  void add();
                }}
              >
                <div
                  data-slot="store-credit-code-field"
                  className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5"
                >
                  <Label htmlFor={`${id}-code`}>{words.code}</Label>
                  <Input
                    {...shared}
                    ref={field}
                    id={`${id}-code`}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value);
                      setError(null);
                    }}
                  />
                </div>
                {withPin && (
                  <div
                    data-slot="store-credit-code-field"
                    className="flex w-24 min-w-0 flex-col gap-1.5"
                  >
                    <Label htmlFor={`${id}-pin`}>{words.pin}</Label>
                    <Input
                      {...shared}
                      ref={pinField}
                      id={`${id}-pin`}
                      inputMode="numeric"
                      value={pin}
                      onChange={(event) => {
                        setPin(event.target.value);
                        setError(null);
                      }}
                    />
                  </div>
                )}
                <Button
                  variant="secondary"
                  size={size}
                  loading={spins}
                  disabled={disabled}
                  onClick={() => void add()}
                >
                  {words.add}
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={false}
                disabled={disabled}
                // Its words begin where the frames above it do.
                className="-ms-2.5 h-auto min-h-8 max-w-full whitespace-normal px-2.5 text-start"
                onClick={() => {
                  wantsFocus.current = true;
                  setOpen(true);
                }}
              >
                <PlusIcon />
                {words.open}
              </Button>
            )}
            <InlineMessage
              id={`${id}-error`}
              tone="error"
              live="assertive"
              className={hasError ? "text-destructive" : undefined}
            >
              {hasError ? error : ""}
            </InlineMessage>
            {region}
          </>
        ),
      },
      ref,
    );
  },
);
