"use client";

import {
  Banner,
  BannerActions,
  BannerClose,
  BannerContent,
  type BannerProps,
  buttonVariants,
  formatMoney,
} from "glowyx-ui";
import {
  type FailedBill,
  bill as ourBill,
  labels as ourLabels,
  locale as ourLocale,
  today as ourToday,
} from "./payment-failed-data";

export interface PaymentFailedBarProps
  extends Omit<BannerProps, "children" | "tone" | "variant" | "rememberAs" | "version" | "open"> {
  /** `null` while nothing is open. Leave the sum out for those who can't pay: the page holds what it is given. */
  bill?:
    | (Pick<FailedBill, "status" | "number" | "until"> &
        Partial<Pick<FailedBill, "amount" | "currency">>)
    | null;
  /** Where one pays: the page with Payment Failed. */
  href?: string;
  /** For somebody who can't pay: who can, and has been told. */
  keeper?: string | null;
  /** Today where the customer lives: "2026-06-18". */
  today?: string;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The same for the whole app, on top of each page. It is quiet at first and stronger in the last two days.
 * Closed, it is back on the next day; on the last day, and after it, it can't be closed.
 */
export function PaymentFailedBar({
  bill = ourBill,
  href = "#pay",
  keeper = null,
  today = ourToday,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: PaymentFailedBarProps) {
  if (!bill || bill.status === "paid" || bill.status === "checking") return null;
  const labels = { ...ourLabels, ...ownLabels };
  const words = labels.bar;
  const { status, number, amount, currency, until } = bill;
  const hasStopped = status === "stopped";
  const left = Math.round((Date.parse(until) - Date.parse(today)) / DAY);
  const isLast = left <= 0;
  const isStrong = hasStopped || left <= 1;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(until),
  );
  const what =
    keeper === null && amount !== undefined && currency !== undefined
      ? words.failed(formatMoney(amount, { currency, locale }))
      : words.failedForOthers;
  const canClose = !hasStopped && !isLast;

  return (
    <Banner
      label={words.name}
      {...props}
      tone={isStrong ? "warning" : "info"}
      variant={isStrong ? "solid" : "soft"}
      toneLabel={isStrong ? words.warning : null}
      // A closed one is another on the next day, and so is that of the next bill.
      {...(canClose && { rememberAs: `payment-failed-${number}`, version: today })}
    >
      <BannerContent suppressHydrationWarning>
        {hasStopped ? words.stopped : what}{" "}
        {!hasStopped && (left === 0 ? labels.lastDay(day) : left > 0 && labels.until(day))}{" "}
        {keeper !== null && words.told(keeper)}
      </BannerContent>
      {keeper === null && (
        <BannerActions>
          <a href={href} className={buttonVariants({ size: "sm", variant: "outline" })}>
            {words.pay}
          </a>
        </BannerActions>
      )}
      {canClose && <BannerClose label={words.close} />}
    </Banner>
  );
}
