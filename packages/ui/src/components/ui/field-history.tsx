"use client";

import { cn } from "cn";
import { HistoryIcon, RotateCcwIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { dayBounds, epochOf, type InstantLike, type TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import { LoadMore, type LoadMoreLabels } from "./load-more.js";
import { RelativeTime } from "./relative-time.js";
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverContent,
  type ResponsivePopoverContentProps,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "./responsive-popover.js";
import { SkeletonText } from "./skeleton-layouts.js";

/** One value that the field has had. */
export interface FieldHistoryEntry {
  id: string;
  /** What it was. `null`, `""` or nothing is written as the word "empty". */
  value: ReactNode;
  /** Who set it. */
  by?: string | undefined;
  /** When it was set: a moment, or a day such as "2026-05-03". */
  at: InstantLike;
  /** Why. */
  reason?: string | undefined;
  /** `false` takes "Bring back" away. */
  restorable?: boolean | undefined;
}

export interface FieldHistoryPage {
  entries: readonly FieldHistoryEntry[];
  /** For the next page. Nothing or `null` when there is no more. */
  cursor?: string | null | undefined;
}

export interface FieldHistoryLabels {
  /** The button and the heading: "History of Price". */
  title: (label: string) => string;
  /** Instead of an empty value. Default "empty". */
  empty: string;
  /** Default "Never changed". */
  never: string;
  /** Who set it. Default "by Ana". */
  by: (name: string) => string;
  /** On the button of an entry. Default "Bring back". */
  bringBack: string;
  /** Its name: "Bring back 1,200 from 3 May". No `value` for what has no text, `date` may be "". */
  bringBackOf: (value: string | undefined, date: string) => string;
  /** Said once it is done: "Price brought back: 1,200". */
  brought: (label: string, value: string | undefined) => string;
  /** When it didn't work and no reason came. */
  restoreFailed: string;
  /** Default "Loading history". */
  loading: string;
  /** Default "The history could not be loaded". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** The button in the corner. Default "Close". */
  close: string;
  /** The words of the button for more. */
  more?: Partial<LoadMoreLabels> | undefined;
}

const english: FieldHistoryLabels = {
  title: (label) => `History of ${label}`,
  empty: "empty",
  never: "Never changed",
  by: (name) => `by ${name}`,
  bringBack: "Bring back",
  bringBackOf: (value, date) => `Bring back ${value ?? "the value"}${date ? ` from ${date}` : ""}`,
  brought: (label, value) =>
    value === undefined ? `${label} brought back` : `${label} brought back: ${value}`,
  restoreFailed: "That didn't work.",
  loading: "Loading history",
  failed: "The history could not be loaded",
  retry: "Try again",
  close: "Close",
};

export interface FieldHistoryOwnProps {
  /** The name of the field, such as "Price". */
  label: string;
  /** Every value it has had, in any order. Use this or `load`. */
  entries?: readonly FieldHistoryEntry[] | undefined;
  /** Gets them when it is opened first, and more with the cursor. */
  load?:
    | ((request: { cursor: string | null; signal: AbortSignal }) => Promise<FieldHistoryPage>)
    | undefined;
  /** Brings a value back. A promise keeps the button busy. Without it there is no button. */
  onRestore?: ((id: string) => unknown) | undefined;
  /** Which record this is. Another one, and what was loaded or waited for is forgotten. */
  resetKey?: string | number | undefined;
  /** The button that opens it. Default: a button with a clock. */
  children?: ReactElement | undefined;
  /** Whether it is open. */
  open?: boolean | undefined;
  /** Whether it starts open. Default false. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Where it opens on a wide screen. Default "bottom". */
  side?: ResponsivePopoverContentProps["side"] | undefined;
  /** The size of the button with the clock. Default "sm". */
  size?: "xs" | "sm" | "md" | undefined;
  /** For dates and numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone the dates are written in. Default: the reader's own. */
  timeZone?: TimeZoneId | undefined;
  /** What "3 days ago" is counted from. Default: the clock. */
  now?: InstantLike | undefined;
  /** The words. Default: English. */
  labels?: Partial<FieldHistoryLabels> | undefined;
}

export type FieldHistoryProps = FieldHistoryOwnProps &
  Omit<PartProps<"span">, keyof FieldHistoryOwnProps>;

interface Loaded {
  key: string | number | undefined;
  status: "idle" | "loading" | "ready" | "failed";
  entries: readonly FieldHistoryEntry[];
  cursor: string | null;
}

const empty = (key: Loaded["key"]): Loaded => ({
  key,
  status: "idle",
  entries: [],
  cursor: null,
});

const isEmpty = (value: ReactNode) =>
  value === null || value === undefined || value === "" || value === false;

/** A plain day is its first moment. What can't be read is older than everything, and has no date. */
const moment = (at: InstantLike, zone: TimeZoneId): number | undefined => {
  try {
    return epochOf(isPlainDate(at) ? dayBounds(at, zone).start : at);
  } catch {
    return undefined;
  }
};
interface Refusal {
  id: string;
  message: string;
}

/** A button at a field, and every value the field has had: who set it, when and why. */
export const FieldHistory = forwardRef<HTMLElement, FieldHistoryProps>(function FieldHistory(
  {
    label,
    entries,
    load,
    onRestore,
    resetKey,
    children,
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    side = "bottom",
    size = "sm",
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
    labels: given,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...given };
  const { locale, timeZone, now } = useDateSettings({
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
  });
  const [own, setOwn] = useState(defaultOpen);
  const open = givenOpen ?? own;
  // Each time it opens has a number, so that a late answer knows whether it is still meant.
  const opening = useRef(0);
  const isOpen = useRef(open);
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };

  const [loaded, setLoaded] = useState(() => empty(resetKey));
  if (loaded.key !== resetKey) setLoaded(empty(resetKey));
  const request = useRef<AbortController | null>(null);

  const page = useStableCallback(async (cursor: string | null) => {
    if (!load) return;
    const controller = new AbortController();
    request.current = controller;
    if (cursor === null) setLoaded((last) => ({ ...last, status: "loading" }));
    try {
      const next = await load({ cursor, signal: controller.signal });
      if (controller.signal.aborted) return;
      setLoaded((last) => ({
        key: last.key,
        status: "ready",
        entries: [...last.entries, ...next.entries],
        cursor: next.cursor ?? null,
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      // A first page says so in the list; the button for more says it for itself.
      if (cursor !== null) throw error;
      setLoaded((last) => ({ ...last, status: "failed" }));
    }
  });

  useEffect(() => {
    if (open && load && loaded.status === "idle") void page(null);
  }, [open, load, loaded.status, page]);

  // What waits for the record before this one is for nobody.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it ends what was asked for this key
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [resetKey],
  );

  const { announce, region } = useAnnounce();
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // What comes back late is said where a reader of the open list hears it.
  const [late, setLate] = useState<{ text: string } | null>(null);
  // It ends where it closes, whoever closed it: the app can do that without telling.
  useIsomorphicLayoutEffect(() => {
    isOpen.current = open;
    if (!open) return;
    return () => {
      isOpen.current = false;
      opening.current += 1;
      // What was refused or came late was for this opening.
      setRefusal(null);
      setLate(null);
    };
  }, [open]);
  const tell = (text: string) => {
    if (isOpen.current) setLate({ text });
    else announce(text);
  };
  const restore = useAsyncAction(
    // eslint-disable-next-line -- the rest is only handed on to onSuccess and onError
    async (_context, id: string, _opening: number, _said: string) => onRestore?.(id),
    {
      failedMessage: labels.restoreFailed,
      onSuccess: (_, _id, at, said) => {
        // It closes now, where this is the opening that asked.
        if (at === opening.current) announce(said);
        else tell(said);
        // The history has one more entry now.
        request.current?.abort();
        setLoaded(empty(resetKey));
        // A later opening isn't closed by the answer to an earlier one.
        if (at === opening.current) change(false);
      },
      onError: (error, id, at) => {
        const message =
          (error instanceof Error ? error.message : String(error ?? "")) || labels.restoreFailed;
        if (at === opening.current) setRefusal({ id, message });
        else tell(message);
      },
    },
  );
  const cancel = restore.cancel;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it ends what was asked for this key
  useEffect(
    () => () => {
      cancel();
      setRefusal(null);
    },
    [cancel, resetKey],
  );

  const all = load ? loaded.entries : entries;
  const sorted = useMemo(() => {
    const timeOf = ({ at }: FieldHistoryEntry) => moment(at, timeZone) ?? Number.NEGATIVE_INFINITY;
    return [...(all ?? [])].sort((a, b) => timeOf(b) - timeOf(a));
  }, [all, timeZone]);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const textOf = (value: ReactNode) =>
    isEmpty(value)
      ? labels.empty
      : typeof value === "number"
        ? numbers.format(value)
        : typeof value === "string"
          ? value
          : undefined;
  const dateOf = (at: InstantLike) => {
    const time = moment(at, timeZone);
    if (time === undefined) return "";
    const year = (of: number) =>
      new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone }).format(of);
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      ...(year(time) === year(Date.now()) ? {} : { year: "numeric" }),
      timeZone,
    }).format(time);
  };

  const title = labels.title(label);
  const run = (entry: FieldHistoryEntry) => {
    setRefusal(null);
    setBusy(entry.id);
    void restore.run(entry.id, opening.current, labels.brought(label, textOf(entry.value)));
  };

  return usePart(
    "span",
    "field-history",
    "inline-flex",
    {
      ...props,
      children: (
        <>
          <ResponsivePopover open={open} onOpenChange={(next) => change(next)}>
            {children ? (
              <ResponsivePopoverTrigger render={children} />
            ) : (
              <ResponsivePopoverTrigger
                render={
                  <IconButton size={size} label={title}>
                    <HistoryIcon />
                  </IconButton>
                }
              />
            )}
            <ResponsivePopoverContent side={side} size="md" closeLabel={labels.close}>
              <History
                title={title}
                labels={labels}
                status={load ? loaded.status : "ready"}
                entries={sorted}
                cursor={load ? loaded.cursor : null}
                locale={locale}
                timeZone={timeZone}
                now={now}
                textOf={textOf}
                dateOf={dateOf}
                canRestore={onRestore !== undefined}
                busy={restore.pending ? busy : null}
                refusal={refusal}
                late={late}
                onRetry={() => void page(null)}
                onMore={page}
                onRestore={run}
              />
            </ResponsivePopoverContent>
          </ResponsivePopover>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

interface HistoryProps {
  title: string;
  labels: FieldHistoryLabels;
  status: Loaded["status"];
  entries: readonly FieldHistoryEntry[];
  cursor: string | null;
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  now: InstantLike | undefined;
  textOf: (value: ReactNode) => string | undefined;
  dateOf: (at: InstantLike) => string;
  canRestore: boolean;
  busy: string | null;
  refusal: Refusal | null;
  late: { text: string } | null;
  onRetry: () => void;
  onMore: (cursor: string | null) => Promise<void>;
  onRestore: (entry: FieldHistoryEntry) => void;
}

/** What stands in the popup. A component of its own, so that the focus is looked after inside it. */
function History({
  title,
  labels,
  status,
  entries,
  cursor,
  locale,
  timeZone,
  now,
  textOf,
  dateOf,
  canRestore,
  busy,
  refusal,
  late,
  onRetry,
  onMore,
  onRestore,
}: HistoryProps) {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  // Every draw: an entry, its button or the button for more may have gone.
  useFocusHandover(root, {}, () => heading.current);
  const { announce, region } = useAnnounce();
  const failed = status === "failed" ? labels.failed : undefined;
  const message = refusal?.message ?? failed;
  useEffect(() => {
    if (message) announce(message);
  }, [message, announce]);
  useEffect(() => {
    if (late) announce(late.text);
  }, [late, announce]);
  // What today's value is: that of the newest entry.
  const current = entries[0]?.value;

  return (
    <div ref={root} data-slot="field-history-panel" className="flex min-h-0 flex-col">
      <ResponsivePopoverHeader>
        <ResponsivePopoverTitle
          ref={heading}
          tabIndex={-1}
          className="rounded-sm wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {title}
        </ResponsivePopoverTitle>
      </ResponsivePopoverHeader>
      <ResponsivePopoverBody className="max-h-80 overflow-y-auto">
        {status === "idle" || status === "loading" ? (
          <div aria-busy="true">
            <span data-slot="field-history-text" className="sr-only">
              {labels.loading}
            </span>
            <SkeletonText lines={3} size="sm" aria-hidden="true" />
          </div>
        ) : status === "failed" ? (
          <div data-slot="field-history-failed" className="flex flex-col items-start gap-2">
            <p>{labels.failed}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              {labels.retry}
            </Button>
          </div>
        ) : entries.length === 0 && cursor === null ? (
          <p data-slot="field-history-never" className="text-muted-foreground">
            {labels.never}
          </p>
        ) : (
          <>
            <ol data-slot="field-history-list" className="flex flex-col gap-3">
              {entries.map((entry, index) => {
                const meta = `${id}-${index}`;
                const date = dateOf(entry.at);
                const restorable =
                  canRestore &&
                  index > 0 &&
                  entry.restorable !== false &&
                  !Object.is(entry.value, current);
                return (
                  <li
                    key={entry.id}
                    data-slot="field-history-entry"
                    className="flex min-w-0 flex-col items-start gap-0.5 border-border border-s-2 ps-3 text-sm"
                  >
                    <span
                      data-slot="field-history-value"
                      className={cn(
                        "max-w-full font-medium wrap-anywhere whitespace-pre-wrap",
                        isEmpty(entry.value) && "text-muted-foreground italic",
                      )}
                    >
                      <bdi>
                        {isEmpty(entry.value) || typeof entry.value === "number"
                          ? textOf(entry.value)
                          : entry.value}
                      </bdi>
                    </span>
                    <span
                      data-slot="field-history-text"
                      id={meta}
                      className="text-muted-foreground wrap-anywhere"
                    >
                      {entry.by !== undefined && <bdi>{labels.by(entry.by)}</bdi>}
                      {entry.by !== undefined && date !== "" && " · "}
                      {date !== "" && (
                        <RelativeTime
                          value={entry.at}
                          locale={locale}
                          timeZone={timeZone}
                          now={now}
                        />
                      )}
                    </span>
                    {entry.reason !== undefined && (
                      <span data-slot="field-history-text" className="max-w-full wrap-anywhere">
                        <bdi>{entry.reason}</bdi>
                      </span>
                    )}
                    {restorable && (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={busy === entry.id}
                        disabled={busy !== null && busy !== entry.id}
                        focusableWhenDisabled
                        aria-label={labels.bringBackOf(textOf(entry.value), date)}
                        aria-describedby={meta}
                        onClick={() => onRestore(entry)}
                      >
                        <RotateCcwIcon
                          data-slot="field-history-icon"
                          aria-hidden="true"
                          className="rtl:-scale-x-100"
                        />
                        {labels.bringBack}
                      </Button>
                    )}
                    {refusal?.id === entry.id && (
                      <p data-slot="field-history-refused" className="wrap-anywhere">
                        {refusal.message}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
            {cursor !== null && (
              <LoadMore
                hasMore
                onLoadMore={() => onMore(cursor)}
                labels={labels.more}
                className="pt-3"
              />
            )}
          </>
        )}
      </ResponsivePopoverBody>
      {region}
    </div>
  );
}
