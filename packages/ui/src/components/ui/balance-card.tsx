"use client";

import { cn } from "cn";
import { ClockAlertIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useId,
} from "react";
import { useMoney } from "../../hooks/use-money.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { cardClasses } from "../../lib/card-classes.js";
import type { MoneyAmount } from "../../lib/money.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { toneSurfaces } from "../../lib/tone-styles.js";
import { CopyButton } from "./copy-button.js";
import { IconToggle } from "./icon-button.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { RelativeTime } from "./relative-time.js";

/** The words that the card writes itself. */
export interface BalanceCardLabels {
  /** Default "Balance". */
  balance: string;
  /** Default "Available". */
  available: string;
  /** Default "Pending". */
  pending: string;
  /** Beside a balance below zero. Default "Overdrawn". */
  overdrawn: string;
  /** In place of a balance that is `null`, and of what is no amount. Default "Not available". */
  unknown: string;
  /** The name of the button that covers the figures. Default "Hide amounts". */
  cover: string;
  /** What a covered figure says to screen readers. Default "hidden". */
  covered: string;
  /** Before the time. Default "Updated". */
  updated: string;
  /** Said after a time that is too long ago. Default "may be out of date". */
  stale: string;
  /** What the account number says to screen readers. Default "Account number". */
  number: string;
  /** What its last four digits say. Default "Account number ending in 5678". */
  numberEnd: (last: string) => string;
  /** The name of the button beside the whole number. Default "Copy the account number". */
  copyNumber: string;
}

const english: BalanceCardLabels = {
  balance: "Balance",
  available: "Available",
  pending: "Pending",
  overdrawn: "Overdrawn",
  unknown: "Not available",
  cover: "Hide amounts",
  covered: "hidden",
  updated: "Updated",
  stale: "may be out of date",
  number: "Account number",
  numberEnd: (last) => `Account number ending in ${last}`,
  copyNumber: "Copy the account number",
};

export interface BalanceCardFigure {
  /** What it is, such as "This month". */
  label: string;
  /** How much, with a point in every language: 120 or "120.00". */
  amount: MoneyAmount;
  /** Writes a plus as well as a minus. Default `false`. */
  signed?: boolean | undefined;
}

export interface BalanceCardOwnProps {
  /** What the account is called. */
  name: string;
  /** What sort of account it is, such as "Current account". */
  kind?: string | undefined;
  /** What is in it, with a point in every language. `null` where nobody can say. */
  balance: MoneyAmount | null;
  /** What can be spent of it. It shows only where it isn't the same as the balance. */
  available?: MoneyAmount | null | undefined;
  /** What is on its way in, or out with a minus. */
  pending?: MoneyAmount | null | undefined;
  /** More figures beside these. They are covered as well. */
  figures?: readonly BalanceCardFigure[] | undefined;
  /** An ISO 4217 code such as "EUR". Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** The account number. Its last four digits show. */
  number?: string | undefined;
  /** Shows the whole number, with a button that copies it, while the figures aren't covered. Default `false`. */
  fullNumber?: boolean | undefined;
  /** When the figures were right: an ISO text with its zone, milliseconds or a Date. */
  updatedAt?: InstantLike | undefined;
  /** After how many milliseconds they may be out of date. Default a day. */
  staleAfter?: number | undefined;
  /**
   * A small chart of 40, 48 or 64px. While the figures are covered a line stands in its place, since a
   * chart tells them too.
   */
  chart?: ReactNode | undefined;
  /** Whether the figures are covered, when you hold that yourself. */
  covered?: boolean | undefined;
  /** Whether they are covered at first. Default `false`. */
  defaultCovered?: boolean | undefined;
  /** Runs when the button is pressed. With `covered` and without this the card has no button. */
  onCoveredChange?: ((covered: boolean) => void) | undefined;
  /**
   * Keeps under this name in the visitor's browser whether the figures are covered. All cards with the
   * same name cover them together. Until the browser has said it they are covered.
   */
  storageKey?: string | undefined;
  /** Makes the whole card a link to the account. */
  href?: string | undefined;
  /** Your router's link instead of `href`. */
  linkRender?: ReactElement | undefined;
  /** Default `"surface"`. */
  variant?: "surface" | "primary" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The level of the name as a heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The language of the figures. Default: the MoneyProvider's, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, so that its HTML says already how old the figures are. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<BalanceCardLabels> | undefined;
  /** What stands below, normally BalanceCardActions. */
  children?: ReactNode | undefined;
}

export type BalanceCardProps = BalanceCardOwnProps &
  Omit<ComponentPropsWithoutRef<"article">, keyof BalanceCardOwnProps>;

const DAY = 86_400_000;

const sizes = {
  sm: { card: "gap-3 p-4", line: "h-8 [--glowyx-balance:1.5rem]", chart: "h-10", name: "text-sm" },
  md: {
    card: "gap-4 p-5",
    line: "h-9 [--glowyx-balance:1.875rem]",
    chart: "h-12",
    name: "text-base",
  },
  lg: {
    card: "gap-5 p-6",
    line: "h-11 [--glowyx-balance:2.25rem]",
    chart: "h-16",
    name: "text-lg",
  },
};

/** As long for every amount, or it would tell how much there is. */
const DOTS = "\u2022".repeat(6);

const parseCovered = (raw: unknown) => (typeof raw === "boolean" ? raw : undefined);

function timeOf(moment: InstantLike | undefined): number | undefined {
  if (moment === undefined) return undefined;
  try {
    return epochOf(moment);
  } catch {
    // RelativeTime, which then stands alone, says what is wrong with it.
    return undefined;
  }
}

/** An IBAN is written by fours, as it stands on paper. */
const isIban = (plain: string) => /^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/i.test(plain);

/** An account with its balance and what can be spent of it. Its figures can be covered. */
export const BalanceCard = forwardRef<HTMLElement, BalanceCardProps>(function BalanceCard(
  {
    name,
    kind,
    balance,
    available,
    pending,
    figures = [],
    currency,
    number,
    fullNumber = false,
    updatedAt,
    staleAfter = DAY,
    chart,
    covered: givenCovered,
    defaultCovered = false,
    onCoveredChange,
    storageKey,
    href,
    linkRender,
    variant = "surface",
    size = "md",
    headingLevel = 3,
    locale,
    now,
    labels,
    className,
    children,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const id = useId();
  const money = useMoney({ currency, locale }, "BalanceCard");
  const kept = useRemembered(givenCovered === undefined ? storageKey : undefined, {
    defaultValue: defaultCovered,
    parse: parseCovered,
  });
  // A server doesn't know what the visitor has chosen, and what it sends can be seen before the page wakes up.
  const isCovered = givenCovered ?? (!kept.known || kept.value);

  const updated = timeOf(updatedAt);
  const time = useNow({ now, paused: updated === undefined });
  const isStale = updated !== undefined && time !== null && time - updated > staleAfter;

  const isPrimary = variant === "primary";
  const look = sizes[size];
  const quiet = isPrimary ? "" : "text-muted-foreground";
  const Heading = `h${headingLevel}` as const;

  const total = balance === null ? "" : money.format(balance);
  const spendable = available == null ? "" : money.format(available);
  const more = [
    ...(spendable && spendable !== total
      ? [{ id: "available", label: words.available, text: spendable }]
      : []),
    ...(pending == null
      ? []
      : [
          {
            id: "pending",
            label: words.pending,
            text: money.format(pending, { signDisplay: "exceptZero" }),
          },
        ]),
    ...figures.map(({ label, amount, signed }, index) => ({
      id: `${index} ${label}`,
      label,
      text: money.format(amount, signed ? { signDisplay: "exceptZero" } : undefined),
    })),
  ];
  // Below zero as it is written: less than half a cent isn't.
  const isOverdrawn =
    !isCovered && balance !== null && money.format(balance, { signDisplay: "never" }) !== total;

  /** Nothing of a covered figure is in the page: not its text, its length or a word about it. */
  const cover = (
    <>
      <span aria-hidden="true">{DOTS}</span>
      <span data-slot="balance-card-covered" className="sr-only">
        {words.covered}
      </span>
    </>
  );

  const plain = number?.replace(/\s/g, "") ?? "";
  const isWhole = fullNumber && !isCovered;
  // Two numbers with a space between them, such as a sort code and an account, stay two.
  const whole = isIban(plain) ? plain.replace(/.{4}(?=.)/g, "$& ") : (number?.trim() ?? "");
  const last = plain.slice(-4);

  return (
    <LinkArea
      {...(props as PartProps<"div">)}
      ref={ref}
      render={<article />}
      lift={href !== undefined || linkRender !== undefined}
      data-slot="balance-card"
      data-variant={variant}
      data-size={size}
      data-covered={isCovered ? "" : undefined}
      aria-labelledby={props["aria-label"] ? undefined : (props["aria-labelledby"] ?? `${id}name`)}
      className={cn(
        cardClasses,
        look.card,
        isPrimary &&
          "border-transparent bg-primary text-primary-foreground [print-color-adjust:exact]",
        className,
      )}
    >
      <div data-slot="balance-card-header" className="flex items-start justify-between gap-3">
        <div data-slot="balance-card-title" className="min-w-0 wrap-anywhere">
          <Heading
            id={`${id}name`}
            data-slot="balance-card-name"
            className={cn("font-semibold leading-6", look.name)}
          >
            {href !== undefined || linkRender ? (
              <LinkOverlay href={href} render={linkRender}>
                <bdi>{name}</bdi>
              </LinkOverlay>
            ) : (
              <bdi>{name}</bdi>
            )}
          </Heading>
          {kind && (
            <p data-slot="balance-card-kind" className={cn("text-sm leading-5", quiet)}>
              {kind}
            </p>
          )}
        </div>
        {(givenCovered === undefined || onCoveredChange) && (
          <IconToggle
            label={words.cover}
            size="sm"
            pressed={isCovered}
            onPressedChange={(next) => {
              if (givenCovered === undefined) kept.setValue(next);
              onCoveredChange?.(next);
            }}
            // It is an eye that is shut or open. A fill would say it twice, in colours that a primary card swallows.
            className="-me-1.5 -mt-1 shrink-0 text-inherit hover:bg-current/10 data-pressed:border-transparent data-pressed:bg-transparent data-pressed:text-inherit data-pressed:hover:bg-current/10"
          >
            {isCovered ? <EyeOffIcon /> : <EyeIcon />}
          </IconToggle>
        )}
      </div>

      <dl data-slot="balance-card-figures" className="flex flex-wrap gap-x-6 gap-y-3">
        <div data-slot="balance-card-balance" className="w-full min-w-0">
          <dt
            data-slot="balance-card-label"
            className={cn("flex min-h-6 flex-wrap items-center gap-x-2 text-sm", quiet)}
          >
            {words.balance}
            {isOverdrawn && (
              <span
                data-slot="balance-card-overdrawn"
                className={cn(
                  toneSurfaces.soft.error,
                  "rounded-full px-2 font-medium text-xs leading-4.5",
                )}
              >
                {words.overdrawn}
              </span>
            )}
          </dt>
          <dd
            data-slot="balance-card-amount"
            // The line is as high for a long amount in small letters, and for a covered one.
            className={cn(
              "@container relative flex items-center font-semibold tabular-nums tracking-tight",
              look.line,
            )}
          >
            {isCovered || total ? (
              <span
                data-slot="balance-card-figure"
                style={{ "--glowyx-balance-signs": isCovered ? 6 : total.length } as CSSProperties}
                className="whitespace-nowrap text-[length:clamp(0.75rem,100cqi_/_(var(--glowyx-balance-signs)_*_0.6),var(--glowyx-balance))] leading-none"
                suppressHydrationWarning
              >
                {isCovered ? cover : <bdi suppressHydrationWarning>{total}</bdi>}
              </span>
            ) : (
              <span data-slot="balance-card-unknown" className={cn("font-normal text-base", quiet)}>
                {words.unknown}
              </span>
            )}
          </dd>
        </div>
        {more.map(({ id, label, text }) => (
          <div key={id} data-slot="balance-card-more" className="min-w-0 text-sm leading-5">
            <dt data-slot="balance-card-label" className={quiet}>
              {label}
            </dt>
            <dd
              data-slot="balance-card-amount"
              className="relative font-medium tabular-nums wrap-anywhere"
            >
              {isCovered ? cover : <bdi suppressHydrationWarning>{text || words.unknown}</bdi>}
            </dd>
          </div>
        ))}
      </dl>

      {chart != null && (
        <div
          data-slot="balance-card-chart"
          className={cn("flex min-w-0 items-center *:max-w-full", look.chart)}
        >
          {isCovered ? (
            <span
              aria-hidden="true"
              data-slot="balance-card-chart-cover"
              className="w-full border-current/40 border-t-2 border-dashed"
            />
          ) : (
            chart
          )}
        </div>
      )}

      {(plain || updated !== undefined) && (
        <div
          data-slot="balance-card-foot"
          className={cn(
            "flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs leading-5",
            quiet,
          )}
        >
          {plain && (
            <span data-slot="balance-card-number" className="flex min-w-0 items-center gap-1">
              <span
                data-slot="balance-card-digits"
                // Above the link's surface, so that it can be selected.
                className="relative z-2 min-w-0 cursor-text select-text tabular-nums wrap-anywhere"
              >
                <span data-slot="balance-card-digits-label" className="sr-only">
                  {isWhole ? `${words.number} ` : words.numberEnd(last)}
                </span>
                <bdi dir="ltr" aria-hidden={isWhole ? undefined : true}>
                  {isWhole ? whole : `\u2022\u2022\u2022\u2022 ${last}`}
                </bdi>
              </span>
              {isWhole && (
                <CopyButton
                  // Banks take an IBAN without its spaces.
                  value={isIban(plain) ? plain : whole}
                  size="xs"
                  label={words.copyNumber}
                  className="text-inherit hover:bg-current/10"
                />
              )}
            </span>
          )}
          {updated !== undefined && (
            <span
              data-slot="balance-card-updated"
              data-stale={isStale ? "" : undefined}
              className={cn(
                "relative inline-flex min-w-0 items-center gap-1",
                isStale && !isPrimary && "text-foreground",
                isStale && "font-medium",
              )}
            >
              {isStale && (
                <ClockAlertIcon
                  aria-hidden="true"
                  data-slot="balance-card-stale-icon"
                  className="size-3.5 shrink-0"
                />
              )}
              <span>
                {words.updated} <RelativeTime value={updatedAt} now={now} locale={locale} />
                {isStale && (
                  <span data-slot="balance-card-stale" className="sr-only">
                    , {words.stale}
                  </span>
                )}
              </span>
            </span>
          )}
        </div>
      )}
      {updated === undefined && updatedAt !== undefined && <RelativeTime value={updatedAt} />}
      {children}
    </LinkArea>
  );
});

export type BalanceCardActionsProps = PartProps<"div">;

/** The buttons of an account, such as Send and Request. */
export const BalanceCardActions = forwardRef<HTMLElement, BalanceCardActionsProps>(
  function BalanceCardActions(props, ref) {
    return usePart("div", "balance-card-actions", "flex flex-wrap gap-2", props, ref);
  },
);
