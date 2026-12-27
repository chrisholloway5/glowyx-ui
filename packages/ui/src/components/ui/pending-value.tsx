"use client";

import { cn } from "cn";
import { ArrowRightIcon, ClockIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useRef,
  useState,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { RelativeTime } from "./relative-time.js";

/** The words of a PendingValue. */
export interface PendingValueLabels {
  /** Said between the two values. Default ", will be ". */
  willBe: string;
  /** Said after the waiting one. Default " waiting for approval". */
  waiting: string;
  /** The name of the button. Default "Details of the pending value". */
  details: string;
  /** The title of what it opens. Default "Waiting for approval". */
  title: string;
  /** Default "Changed by". */
  by: string;
  /** Default "Since". */
  since: string;
  /** Default "Reason". */
  reason: string;
  /** Default "Holds from 1 June". */
  from: (date: string) => string;
  /** Default "Withdraw". */
  withdraw: string;
  /** Default "That didn’t work. Try again." */
  failed: string;
}

export const pendingValueLabels: PendingValueLabels = {
  willBe: ", will be ",
  waiting: " waiting for approval",
  details: "Details of the pending value",
  title: "Waiting for approval",
  by: "Changed by",
  since: "Since",
  reason: "Reason",
  from: (date) => `Holds from ${date}`,
  withdraw: "Withdraw",
  failed: "That didn’t work. Try again.",
};

export interface PendingValueOwnProps {
  /** The value that counts now. */
  value: ReactNode;
  /** The value that waits for a yes. Without one, or if it equals `value`, only the value is drawn. */
  pending?: ReactNode | undefined;
  /** Who changed it. Default none. */
  by?: string | undefined;
  /** Since when it waits. Default none. */
  since?: InstantLike | undefined;
  /** Why. Default none. */
  reason?: ReactNode | undefined;
  /** The day from which it holds, such as `"2026-06-01"`. Default none. */
  from?: string | undefined;
  /** Takes the change back. A promise keeps the button busy. Default none. */
  onWithdraw?: (() => unknown) | undefined;
  /** In a line, or one above the other. Default `"inline"`. */
  layout?: "inline" | "stack" | undefined;
  /** The colour of the line under the waiting value. Default `"warning"`. */
  tone?: "default" | "info" | "success" | "warning" | "error" | "brand" | undefined;
  /** The text's size. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of the dates. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the words about time follow once the page is hydrated. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<PendingValueLabels> | undefined;
}

export type PendingValueProps = Omit<PartProps<"span">, keyof PendingValueOwnProps | "children"> &
  PendingValueOwnProps;

const tones = {
  default: "decoration-foreground",
  info: "decoration-info",
  success: "decoration-success",
  warning: "decoration-warning",
  error: "decoration-destructive",
  brand: "decoration-primary",
};

/** The day in words. It has no time, so it is the same in every time zone. */
function dayOf(day: string, locale: Intl.LocalesArgument) {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
}

/** Who changed it, since when and why, behind a button. It goes with what waits. */
function Details({
  by,
  since,
  reason,
  from,
  onWithdraw,
  words,
  value,
  ...time
}: Pick<PendingValueOwnProps, "by" | "since" | "reason" | "from" | "onWithdraw"> & {
  words: PendingValueLabels;
  /** What takes the focus when the button has gone. */
  value: RefObject<HTMLSpanElement | null>;
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  now: InstantLike | undefined;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = useAsyncAction(
    async () => {
      await onWithdraw?.();
    },
    { failedMessage: words.failed },
  );
  const facts: [term: string, detail: ReactNode][] = [];
  if (by) facts.push([words.by, <bdi key="by">{by}</bdi>]);
  if (since !== undefined)
    facts.push([words.since, <RelativeTime key="since" value={since} {...time} />]);
  if (reason) facts.push([words.reason, reason]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // It was read. One that comes while it is closed waits there.
        if (!next && action.error !== null) action.reset();
      }}
    >
      <PopoverTrigger
        ref={trigger}
        render={
          <Button
            size="icon-xs"
            variant="ghost"
            className="ms-1 align-middle"
            aria-label={words.details}
          >
            <ClockIcon aria-hidden="true" />
          </Button>
        }
      />
      <PopoverContent
        size="sm"
        finalFocus={() => (trigger.current?.isConnected ? trigger.current : value.current)}
      >
        <PopoverTitle>{words.title}</PopoverTitle>
        {facts.length > 0 && (
          <dl data-slot="pending-value-facts" className="flex flex-col gap-1 text-sm">
            {facts.map(([term, detail]) => (
              <div
                key={term}
                data-slot="pending-value-fact"
                className="flex min-w-0 flex-wrap gap-x-1.5"
              >
                <dt data-slot="pending-value-term" className="text-muted-foreground">
                  {term}
                </dt>
                <dd data-slot="pending-value-detail" className="min-w-0 wrap-anywhere">
                  {detail}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {from && (
          <p data-slot="pending-value-from" className="text-sm">
            {words.from(dayOf(from, time.locale))}
          </p>
        )}
        {onWithdraw && (
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            loading={action.pending}
            onClick={async () => {
              if ((await action.run()).ok) setOpen(false);
            }}
          >
            {words.withdraw}
          </Button>
        )}
        {action.error !== null && (
          <p role="alert" data-slot="pending-value-error" className="text-destructive text-sm">
            {(action.error as Error).message || words.failed}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The value that counts beside the one that waits for a yes, with who changed it and since when. It
 * takes a line, a table cell or a description list.
 */
export const PendingValue = forwardRef<HTMLSpanElement, PendingValueProps>(
  function PendingValue(props, ref) {
    const { value, pending } = props;
    const waits =
      pending !== null && pending !== undefined && pending !== false && !Object.is(pending, value);
    // Once something has waited, the value keeps an element of ours: it takes the focus of the button.
    const [hasWaited, setHasWaited] = useState(waits);
    if (waits && !hasWaited) setHasWaited(true);
    return waits || hasWaited ? <Both ref={ref} waits={waits} {...props} /> : value;
  },
);

const Both = forwardRef<HTMLSpanElement, PendingValueProps & { waits: boolean }>(function Both(
  {
    waits,
    value,
    pending,
    by,
    since,
    reason,
    from,
    onWithdraw,
    layout = "inline",
    tone = "warning",
    size = "md",
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...pendingValueLabels, ...labels };
  const root = useRef<HTMLSpanElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const current = useRef<HTMLSpanElement>(null);
  const { locale, timeZone, now } = useDateSettings({
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
  });
  // The button goes with what waited, whoever has said yes or taken it back.
  useFocusHandover(root, waits, () => current.current);

  const stack = layout === "stack";
  const hasDetails = by || since !== undefined || reason || from || onWithdraw;
  return usePart(
    "span",
    "pending-value",
    cn(
      "min-w-0 wrap-anywhere",
      // Blocks, and no flex: they follow the `text-end` of a column of numbers.
      stack && "block",
      waits && (size === "sm" ? "text-sm" : "text-base"),
    ),
    {
      className,
      ...props,
      children: (
        <>
          <span
            ref={current}
            tabIndex={-1}
            data-slot="pending-value-current"
            className={cn(
              "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              waits && "font-semibold",
            )}
          >
            {value}
          </span>
          {waits && (
            <span data-slot="pending-value-next" className={cn(stack && "block")}>
              <span data-slot="pending-value-said" className="sr-only">
                {words.willBe}
              </span>
              <ArrowRightIcon
                aria-hidden="true"
                data-slot="pending-value-arrow"
                className={cn(
                  "me-1.5 inline size-3.5 shrink-0 align-middle text-muted-foreground rtl:-scale-x-100",
                  !stack && "ms-1.5",
                )}
              />
              <span
                data-slot="pending-value-pending"
                className={cn(
                  "text-muted-foreground underline decoration-2 decoration-dashed underline-offset-4",
                  tones[tone],
                )}
              >
                {pending}
              </span>
              <span data-slot="pending-value-said" className="sr-only">
                {words.waiting}
              </span>
              {hasDetails ? (
                <Details
                  value={current}
                  {...{ by, since, reason, from, onWithdraw, words, locale, timeZone, now }}
                />
              ) : (
                <ClockIcon
                  aria-hidden="true"
                  data-slot="pending-value-icon"
                  className="ms-1.5 inline size-3.5 shrink-0 align-middle text-muted-foreground"
                />
              )}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-pending": waits ? "" : undefined,
      "data-layout": layout,
      "data-size": size,
      "data-tone": tone,
    },
  );
});
