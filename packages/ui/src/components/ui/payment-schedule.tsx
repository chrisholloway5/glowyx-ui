"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type UseTodayOptions, useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { addDays, addMonths, type PlainDate } from "../../lib/date-utils.js";
import { type MoneyAmount, splitMoney, sumMoney } from "../../lib/money.js";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table.js";

export type PaymentStatus = "paid" | "due" | "late" | "upcoming";

export interface ScheduledPayment {
  /** The day it is due, as "2027-01-31". */
  at: PlainDate;
  amount: MoneyAmount;
  /** What it is for, such as "Deposit". */
  label?: ReactNode | undefined;
  /**
   * How it stands. Without it, one that is still to come says so, and one of a past day says nothing:
   * whether it was paid is yours to know.
   */
  status?: PaymentStatus | undefined;
}

export interface PaymentScheduleLabels extends Record<PaymentStatus, string> {
  /** The name of the list. Default "Payments". */
  list: string;
  /** Before the sum of all payments. Default "Total". */
  total: string;
  /** After it. Default "including €3.00 in fees". */
  fees: (fees: string) => string;
  /** In its place when `fees` is 0. Default "no fees". */
  noFees: string;
  /** In place of a list of one. Default "One payment of €100.00 on 31 Jan 2027". */
  single: (amount: string, day: string) => string;
  /** The heads of the table. Default "Payment", "Day", "Amount" and "Status". */
  payment: string;
  day: string;
  amount: string;
  status: string;
}

const scheduleLabels: PaymentScheduleLabels = {
  list: "Payments",
  paid: "Paid",
  due: "Due",
  late: "Late",
  upcoming: "Upcoming",
  total: "Total",
  fees: (fees) => `including ${fees} in fees`,
  noFees: "no fees",
  single: (amount, day) =>
    day ? `One payment of ${amount} on ${day}` : `One payment of ${amount}`,
  payment: "Payment",
  day: "Day",
  amount: "Amount",
  status: "Status",
};

type Settings = Pick<MoneySettings, "currency" | "locale">;

export interface PaymentScheduleOwnProps
  extends Settings,
    Pick<UseTodayOptions, "now" | "timeZone"> {
  /** The payments, in the order they are due. Or leave them out, and give `total` and `parts`. */
  payments?: readonly ScheduledPayment[] | undefined;
  /**
   * What the payments come to, fees included. With `parts` it is split, to the cent. With `payments` it
   * is written below them.
   */
  total?: MoneyAmount | undefined;
  /** In how many equal payments `total` is split. */
  parts?: number | undefined;
  /** The day of the first of the `parts`. Default: today, once the page knows it. */
  start?: PlainDate | undefined;
  /** How far apart the `parts` are. Default `"month"`. */
  every?: "week" | "month" | { days: number } | undefined;
  /** How much of the total is fees, said beside it. `0` says that there are none. */
  fees?: MoneyAmount | undefined;
  /**
   * Payments beside each other, or below each other. `"auto"` puts them beside each other where there
   * is room. A table knows only one way. Default `"auto"`.
   */
  orientation?: "auto" | "horizontal" | "vertical" | undefined;
  /** Marks along a line, or a table. More than twelve payments are always a table. Default `"line"`. */
  variant?: "line" | "table" | undefined;
  /** Text of 13 or 14px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<PaymentScheduleLabels> | undefined;
}

export type PaymentScheduleProps = PaymentScheduleOwnProps &
  Omit<PartProps<"div">, keyof PaymentScheduleOwnProps | "children">;

/** More than this is no picture any more, but something to look up. */
const MOST_MARKS = 12;

/** The code that ISO 4217 has for no currency: an open shop still shows its numbers. */
const NONE = "XXX";

/** Each day is counted from the first one, or a February would move all that follow it. */
function dayOf(start: PlainDate, every: PaymentScheduleOwnProps["every"], index: number) {
  if (every === "week") return addDays(start, 7 * index);
  if (typeof every === "object") return addDays(start, every.days * index);
  return addMonths(start, index);
}

/** A payment as it is drawn. The day is empty while nobody knows which day it is. */
type Row = Omit<ScheduledPayment, "at"> & { at: PlainDate | "" };

const statusTexts: Record<PaymentStatus, string> = {
  paid: "text-muted-foreground",
  due: "text-foreground",
  late: "text-destructive",
  upcoming: "text-muted-foreground",
};

function StatusText({ status, words }: { status: PaymentStatus; words: PaymentScheduleLabels }) {
  return (
    <span
      data-slot="payment-schedule-status"
      data-status={status}
      className={cn("font-medium", statusTexts[status])}
    >
      {words[status]}
    </span>
  );
}

const markSizes = { sm: "size-4 [&_svg]:size-2.5", md: "size-5 [&_svg]:size-3" };

function Mark({
  status,
  isNext,
  size,
}: {
  status: PaymentStatus | undefined;
  isNext: boolean;
  size: "sm" | "md";
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="payment-schedule-mark"
      data-status={status}
      data-next={isNext ? "" : undefined}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border bg-background [print-color-adjust:exact]",
        markSizes[size],
        status === "paid"
          ? "border-(color:--glowyx-payment-schedule-fill,--theme(--color-primary)) bg-(--glowyx-payment-schedule-fill,--theme(--color-primary)) text-primary-foreground forced-colors:bg-[CanvasText] forced-colors:text-[Canvas]"
          : status === "late"
            ? "border-destructive text-destructive"
            : isNext
              ? "border-2 border-(color:--glowyx-payment-schedule-fill,--theme(--color-primary)) shadow-[0_0_0.75rem_color-mix(in_oklab,var(--glowyx-payment-schedule-fill,var(--primary))_calc(20%_+_35%_*_var(--glow-dark,0)),transparent)] forced-colors:border-[Highlight]"
              : "border-input",
      )}
    >
      {status === "paid" && <CheckIcon strokeWidth={3} />}
      {status === "late" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 10 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <path d="M5 1.6v4M5 8.4v.01" />
        </svg>
      )}
    </span>
  );
}

/**
 * Whole classes for each way to lie. The words stand in the order they are read, day before amount;
 * beside each other, the amount is drawn first. A status never takes a line of its own where there is
 * none: the one that the calendar gives comes after hydration, and nothing below may move then.
 */
const lying = {
  list: "grid auto-cols-[minmax(0,1fr)] grid-flow-col",
  item: "flex-col gap-2 pe-3 pb-0",
  line: "top-(--glowyx-payment-schedule-middle) bottom-auto start-(--glowyx-payment-schedule-mark) end-0 h-px w-auto",
  body: "flex-col items-start gap-0",
  when: "contents",
  day: "order-2",
  sum: "order-1 flex flex-row flex-wrap items-baseline gap-x-1.5",
};
const standing = {
  list: "flex flex-col",
  item: "gap-3 pb-5 last:pb-0",
  line: "top-(--glowyx-payment-schedule-mark) bottom-0 start-(--glowyx-payment-schedule-middle) w-px",
  body: "justify-between gap-x-4",
  when: "flex min-w-0 flex-col",
  day: "",
  sum: "flex shrink-0 gap-x-2 whitespace-nowrap",
};
/** Up to four, from 28rem of room on. */
const few = {
  list: "@md:grid @md:auto-cols-[minmax(0,1fr)] @md:grid-flow-col",
  item: "@md:flex-col @md:gap-2 @md:pe-3 @md:pb-0",
  line: "@md:top-(--glowyx-payment-schedule-middle) @md:bottom-auto @md:start-(--glowyx-payment-schedule-mark) @md:end-0 @md:h-px @md:w-auto",
  body: "@md:flex-col @md:items-start @md:justify-start @md:gap-0",
  when: "@md:contents",
  day: "@md:order-2",
  sum: "@md:order-1 @md:flex-row @md:flex-wrap @md:items-baseline @md:gap-x-1.5",
};
/** Up to six, from 42rem on. */
const some = {
  list: "@2xl:grid @2xl:auto-cols-[minmax(0,1fr)] @2xl:grid-flow-col",
  item: "@2xl:flex-col @2xl:gap-2 @2xl:pe-3 @2xl:pb-0",
  line: "@2xl:top-(--glowyx-payment-schedule-middle) @2xl:bottom-auto @2xl:start-(--glowyx-payment-schedule-mark) @2xl:end-0 @2xl:h-px @2xl:w-auto",
  body: "@2xl:flex-col @2xl:items-start @2xl:justify-start @2xl:gap-0",
  when: "@2xl:contents",
  day: "@2xl:order-2",
  sum: "@2xl:order-1 @2xl:flex-row @2xl:flex-wrap @2xl:items-baseline @2xl:gap-x-1.5",
};

const lineSizes = {
  sm: "[--glowyx-payment-schedule-mark:1rem] [--glowyx-payment-schedule-middle:calc(0.5rem_-_0.5px)]",
  md: "[--glowyx-payment-schedule-mark:1.25rem] [--glowyx-payment-schedule-middle:calc(0.625rem_-_0.5px)]",
};

/**
 * Which payments are due when, and what they come to. It takes no money and reckons no interest. Whether
 * a payment was made is only what `status` says.
 */
export const PaymentSchedule = forwardRef<HTMLDivElement, PaymentScheduleProps>(
  function PaymentSchedule(
    {
      payments,
      total,
      parts,
      start,
      every = "month",
      fees,
      orientation = "auto",
      variant = "line",
      size = "md",
      labels,
      currency: ownCurrency,
      locale: ownLocale,
      now,
      timeZone,
      "aria-label": ownName,
      "aria-labelledby": labelledBy,
      ...props
    },
    ref,
  ) {
    const words = { ...scheduleLabels, ...labels };
    const { currency, locale, format } = useMoney(
      { currency: ownCurrency, locale: ownLocale },
      "PaymentSchedule",
    );
    const today = useToday({ now, timeZone });

    const first = start ?? today;
    const rows: readonly Row[] =
      payments ??
      (total !== undefined && parts
        ? splitMoney(total, parts, currency ?? NONE).map((amount, index) => ({
            at: first ? dayOf(first, every, index) : "",
            amount,
          }))
        : []);

    const states = rows.map(({ status, at }, index): PaymentStatus | undefined => {
      if (status) return status;
      // Parts that begin today are known to do so before anybody knows which day that is.
      if (!payments && !start) return index > 0 ? "upcoming" : "due";
      if (!today || !at || at < today) return undefined;
      return at === today ? "due" : "upcoming";
    });
    const next = states.findIndex((status) => status === "due" || status === "upcoming");

    const hasFees = fees !== undefined && Number(fees) !== 0;
    // The sum of some renewals means nothing, so it takes a total or fees to have one.
    const whole =
      total ??
      (hasFees
        ? sumMoney(
            rows.map(({ amount }) => amount),
            currency ?? NONE,
          )
        : undefined);
    const feeText = fees === undefined ? "" : hasFees ? words.fees(format(fees)) : words.noFees;

    /** Keeps the place of what is only known once the page is hydrated. */
    const placeFor = (text: string) => (
      <span aria-hidden="true" data-slot="payment-schedule-place" className="invisible">
        {text}
      </span>
    );
    const drawDay = (at: Row["at"]) =>
      at ? (
        <time dateTime={at} dir="auto" suppressHydrationWarning>
          {formatDate(at, { locale })}
        </time>
      ) : (
        placeFor(formatDate("2028-12-28", { locale }))
      );
    const named = labelledBy
      ? { "aria-labelledby": labelledBy }
      : { "aria-label": ownName ?? words.list };
    const isTable = rows.length > 1 && (variant === "table" || rows.length > MOST_MARKS);
    const hasLabels = rows.some(({ label }) => label != null && label !== "");

    const drawTable = () => (
      <Table size={size} className="@max-md:[&_:is(th,td)]:px-1" {...named}>
        <TableHeader>
          <TableRow>
            {hasLabels && <TableHead>{words.payment}</TableHead>}
            <TableHead>{words.day}</TableHead>
            <TableHead>{words.status}</TableHead>
            <TableHead numeric>{words.amount}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const status = states[index];
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: two payments may share a day, and a row holds no state
              <TableRow key={index} data-status={status}>
                {hasLabels && <TableCell>{row.label}</TableCell>}
                <TableCell>{drawDay(row.at)}</TableCell>
                <TableCell>
                  {status ? (
                    <StatusText status={status} words={words} />
                  ) : (
                    !today && placeFor(words.upcoming)
                  )}
                </TableCell>
                <TableCell numeric className="whitespace-nowrap" suppressHydrationWarning>
                  {format(row.amount)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        {whole !== undefined && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={hasLabels ? 3 : 2}>
                {words.total}
                {feeText && (
                  <span
                    data-slot="payment-schedule-fees"
                    className="font-normal text-muted-foreground"
                  >
                    {`, ${feeText}`}
                  </span>
                )}
              </TableCell>
              <TableCell
                numeric
                className="whitespace-nowrap font-semibold"
                suppressHydrationWarning
              >
                {format(whole)}
              </TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    );

    const drawLine = () => {
      const wide =
        orientation === "horizontal"
          ? lying
          : orientation === "vertical" || rows.length > 6
            ? undefined
            : rows.length > 4
              ? some
              : few;
      const at = (part: keyof typeof standing) =>
        orientation === "horizontal" ? lying[part] : cn(standing[part], wide?.[part]);
      return (
        <ol
          data-slot="payment-schedule-list"
          // Safari takes a list without bullets for no list.
          // biome-ignore lint/a11y/noRedundantRoles: see above
          role="list"
          {...named}
          className={cn("m-0 min-w-0 list-none p-0", lineSizes[size], at("list"))}
        >
          {rows.map((row, index) => {
            const status = states[index];
            const hasLabel = row.label != null && row.label !== "";
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: two payments may share a day, and a row holds no state
                key={index}
                data-slot="payment-schedule-item"
                data-status={status}
                className={cn("relative flex min-w-0", at("item"))}
              >
                {index < rows.length - 1 && (
                  <span
                    aria-hidden="true"
                    data-slot="payment-schedule-line"
                    className={cn("absolute bg-border forced-colors:bg-[CanvasText]", at("line"))}
                  />
                )}
                <Mark status={status} isNext={index === next} size={size} />
                <span
                  data-slot="payment-schedule-payment"
                  className={cn(
                    "relative flex min-w-0 flex-1 wrap-anywhere",
                    size === "sm" ? "text-[0.8125rem]/4" : "text-sm/5",
                    at("body"),
                  )}
                >
                  <span data-slot="payment-schedule-when" className={at("when")}>
                    {hasLabel && (
                      <span data-slot="payment-schedule-label" className={at("day")}>
                        {row.label}
                      </span>
                    )}{" "}
                    <span
                      data-slot="payment-schedule-day"
                      className={cn("text-muted-foreground", at("day"))}
                    >
                      {drawDay(row.at)}
                    </span>
                  </span>{" "}
                  <span
                    data-slot="payment-schedule-sum"
                    // Below the amount there is room when the day stands below a label.
                    className={cn(
                      hasLabel ? "flex-col items-end" : "flex-row-reverse items-baseline",
                      at("sum"),
                    )}
                  >
                    <span
                      data-slot="payment-schedule-amount"
                      className="font-medium tabular-nums"
                      suppressHydrationWarning
                    >
                      {format(row.amount)}
                    </span>{" "}
                    {status && (
                      <span
                        data-slot="payment-schedule-state"
                        // Most are still to come. The empty mark says that, and here a word does.
                        className={status === "upcoming" ? "sr-only" : undefined}
                      >
                        <StatusText status={status} words={words} />
                      </span>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      );
    };

    const drawSingle = (row: Row) => {
      const status = states[0];
      return (
        <p data-slot="payment-schedule-single" className="m-0">
          {words.single(format(row.amount), row.at ? formatDate(row.at, { locale }) : "")}
          {status && status !== "upcoming" && (
            <>
              {" · "}
              <StatusText status={status} words={words} />
            </>
          )}
        </p>
      );
    };

    const root = usePart(
      "div",
      "payment-schedule",
      cn(
        "@container relative w-full min-w-0 text-foreground",
        size === "sm" ? "text-[0.8125rem]/4" : "text-sm/5",
      ),
      {
        ...props,
        children: (
          <>
            {isTable ? drawTable() : rows.length > 1 ? drawLine() : rows[0] && drawSingle(rows[0])}
            {!isTable && whole !== undefined && (rows.length > 1 || feeText) && (
              <p
                data-slot="payment-schedule-total"
                className={cn(
                  "m-0 flex flex-wrap items-baseline justify-between gap-x-4 border-border border-t",
                  size === "sm" ? "mt-3 pt-3" : "mt-4 pt-4",
                )}
              >
                <span data-slot="payment-schedule-total-label">
                  <span data-slot="payment-schedule-total-word" className="font-semibold">
                    {words.total}
                  </span>
                  {feeText && (
                    <span data-slot="payment-schedule-fees" className="text-muted-foreground">
                      {`, ${feeText}`}
                    </span>
                  )}
                </span>{" "}
                <span
                  data-slot="payment-schedule-total-amount"
                  className="ms-auto font-semibold tabular-nums"
                  suppressHydrationWarning
                >
                  {format(whole)}
                </span>
              </p>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-variant": isTable ? "table" : "line", "data-size": size },
    );
    return rows.length > 0 ? root : null;
  },
);

/** Some equal payments out of a teaser: how many, and how much each. */
export interface TeaserPayments {
  count: number;
  amount: string;
}

export interface PaymentScheduleTeaserLabels {
  /**
   * The line. With a `then` the payments differ by a cent, because the price can't be split evenly.
   * Default "3 payments of €33.33", or "3 payments: first €33.34, then 2 × €33.33".
   */
  payments: (count: number, first: TeaserPayments, then: TeaserPayments | null) => string;
  /** After it, when there are fees. Default "€103.00 in all, with €3.00 in fees". */
  whole: (total: string, fees: string) => string;
  /** The button. Default "How it works". */
  open: string;
  /** The title behind it. Default "Pay in 3 parts". */
  title: (count: number) => string;
  /** The rows behind it. Default "Price", "Fees", "None" and "You pay in all". */
  price: string;
  fees: string;
  noFees: string;
  total: string;
  /** Below them. Default "One payment each month, the first when you order." */
  rhythm: (each: string) => string;
}

const times = ({ count, amount }: TeaserPayments) =>
  count === 1 ? amount : `${count} × ${amount}`;

const teaserLabels: PaymentScheduleTeaserLabels = {
  payments: (count, first, then) =>
    then
      ? `${count} payments: first ${times(first)}, then ${times(then)}`
      : `${count} ${count === 1 ? "payment" : "payments"} of ${first.amount}`,
  whole: (total, fees) => `${total} in all, with ${fees} in fees`,
  open: "How it works",
  title: (count) => `Pay in ${count} ${count === 1 ? "part" : "parts"}`,
  price: "Price",
  fees: "Fees",
  noFees: "None",
  total: "You pay in all",
  rhythm: (each) => `One payment each ${each}, the first when you order.`,
};

export interface PaymentScheduleTeaserOwnProps extends Settings {
  /** The price, without the fees. */
  amount: MoneyAmount;
  /** In how many payments it is split, with the fees. */
  parts: number;
  /**
   * What is paid on top of the price. It has to be said, so it has to be given: `0` when there are none.
   * With fees, the whole cost stands beside the payments.
   */
  fees: MoneyAmount;
  /** The time between two payments, in one word. Default `"month"`. */
  each?: string | undefined;
  /** Who lends the money: a name, or a PaymentMark with a `label`. It stands below the rows. */
  provider?: ReactNode | undefined;
  /** The terms, in the popover: what happens when somebody pays late, and a link to the contract. */
  children?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<PaymentScheduleTeaserLabels> | undefined;
}

export type PaymentScheduleTeaserProps = PaymentScheduleTeaserOwnProps &
  Omit<PartProps<"div">, keyof PaymentScheduleTeaserOwnProps>;

/** One line for a product's page: how much each payment is, with the whole cost and the terms behind a button. */
export const PaymentScheduleTeaser = forwardRef<HTMLDivElement, PaymentScheduleTeaserProps>(
  function PaymentScheduleTeaser(
    {
      amount,
      parts,
      fees,
      each = "month",
      provider,
      children,
      labels,
      currency: ownCurrency,
      locale,
      ...props
    },
    ref,
  ) {
    const words = { ...teaserLabels, ...labels };
    const { currency = NONE, format } = useMoney(
      { currency: ownCurrency, locale },
      "PaymentScheduleTeaser",
    );
    const hasFees = Number(fees) !== 0;
    const total = sumMoney([amount, fees], currency);
    const split = splitMoney(total, parts, currency);
    // The larger ones come first, and there are two amounts at most.
    const larger = split.filter((part) => part === split[0]);
    const smaller = split.slice(larger.length);
    const group = (some: readonly string[]): TeaserPayments => ({
      count: some.length,
      amount: format(some[0] ?? 0),
    });

    const row = (name: string, value: ReactNode, isTotal = false) => (
      <div
        data-slot="payment-schedule-teaser-row"
        className={cn(
          "flex flex-wrap justify-between gap-x-4",
          isTotal && "border-border border-t pt-2 font-semibold",
        )}
      >
        <dt
          data-slot="payment-schedule-teaser-name"
          className={isTotal ? undefined : "text-muted-foreground"}
        >
          {name}
        </dt>
        <dd data-slot="payment-schedule-teaser-value" className="m-0 ms-auto tabular-nums">
          {value}
        </dd>
      </div>
    );

    return usePart(
      "div",
      "payment-schedule-teaser",
      "flex min-w-0 flex-wrap items-center gap-x-2 text-foreground text-sm/6 wrap-anywhere",
      {
        ...props,
        children: (
          <>
            <span
              data-slot="payment-schedule-teaser-text"
              className="min-w-0 tabular-nums"
              suppressHydrationWarning
            >
              {words.payments(parts, group(larger), smaller.length > 0 ? group(smaller) : null)}
              {hasFees && `, ${words.whole(format(total), format(fees))}`}
            </span>{" "}
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="link"
                    size="sm"
                    className="h-6 px-0 text-muted-foreground text-sm underline"
                  />
                }
              >
                {words.open}
              </PopoverTrigger>
              <PopoverContent align="start" className="text-sm">
                <PopoverTitle>{words.title(parts)}</PopoverTitle>
                <dl data-slot="payment-schedule-teaser-rows" className="m-0 flex flex-col gap-2">
                  {row(words.price, format(amount))}
                  {row(words.fees, hasFees ? format(fees) : words.noFees)}
                  {row(words.total, format(total), true)}
                </dl>
                {each && (
                  <p data-slot="payment-schedule-teaser-rhythm" className="m-0">
                    {words.rhythm(each)}
                  </p>
                )}
                {children != null && (
                  <div data-slot="payment-schedule-teaser-terms" className="text-muted-foreground">
                    {children}
                  </div>
                )}
                {provider != null && (
                  <div
                    data-slot="payment-schedule-teaser-provider"
                    className="flex items-center gap-2 text-muted-foreground"
                  >
                    {provider}
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
