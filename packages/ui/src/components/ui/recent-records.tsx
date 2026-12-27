"use client";

import { cn } from "cn";
import { HistoryIcon, PinIcon, XIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { matchScore } from "../../lib/match-score.js";
import { safeUrl } from "../../lib/safe-url.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import { Input } from "./input.js";
import { RelativeTime } from "./relative-time.js";
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverContent,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "./responsive-popover.js";
import { SkeletonText } from "./skeleton-layouts.js";

/** A record that was open. */
export interface RecentRecord {
  id: string;
  /** Such as "invoice". With the id it says which record it is. */
  kind: string;
  title: string;
  /** Where it opens. An address that runs a script is dropped. */
  href: string;
  detail?: string | undefined;
  /** When it was open last, in milliseconds. */
  at: number;
  pinned?: boolean | undefined;
}

export interface RecentRecordsLabels {
  /** The button of the popover. Default "Recent". */
  button: string;
  /** Default "Recent records". */
  title: string;
  /** Default "Search recent records". */
  search: string;
  /** Default "Pinned". */
  pinned: string;
  /** Default "Lately". */
  lately: string;
  /** The toggle of a row: "Pin Nordwind". */
  pin: (title: string) => string;
  /** Default "Remove Nordwind from recent records". */
  remove: (title: string) => string;
  /** Said once it is pinned, unpinned or removed. */
  wasPinned: (title: string) => string;
  wasUnpinned: (title: string) => string;
  wasRemoved: (title: string) => string;
  /** Default "Nothing opened yet". */
  empty: string;
  /** Default "Nothing matches". */
  none: string;
  /** How many match, said while one searches. */
  found: (written: string, count: number) => string;
  /** The button in the corner of the popover. Default "Close". */
  close: string;
}

const english: RecentRecordsLabels = {
  button: "Recent",
  title: "Recent records",
  search: "Search recent records",
  pinned: "Pinned",
  lately: "Lately",
  pin: (title) => `Pin ${title}`,
  remove: (title) => `Remove ${title} from recent records`,
  wasPinned: (title) => `${title} pinned`,
  wasUnpinned: (title) => `${title} unpinned`,
  wasRemoved: (title) => `${title} removed`,
  empty: "Nothing opened yet",
  none: "Nothing matches",
  found: (written, count) => (count === 1 ? "1 record" : `${written} records`),
  close: "Close",
};

const keyOf = (record: { id: string; kind: string }) => JSON.stringify([record.kind, record.id]);

/** What was stored by somebody else, or by an older version, is left out. */
function readRecords(raw: unknown): RecentRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (record: Partial<RecentRecord> | null): record is RecentRecord =>
      typeof record?.id === "string" &&
      typeof record.kind === "string" &&
      typeof record.title === "string" &&
      typeof record.href === "string" &&
      typeof record.at === "number" &&
      safeUrl(record.href) !== null,
  );
}

const newestFirst = (records: readonly RecentRecord[]) => [...records].sort((a, b) => b.at - a.at);

const is = (record: RecentRecord, id: string, kind: string | undefined) =>
  record.id === id && (kind === undefined || record.kind === kind);

/** Outside the component: a press asks the reader's clock. */
const clock = () => Date.now();

const nothing: RecentRecord[] = [];

export interface UseRecentRecordsOptions {
  /** How many that aren't pinned are kept. Default 20. */
  max?: number | undefined;
}

export interface UseRecentRecordsReturn {
  /** Newest first. */
  records: RecentRecord[];
  /** `false` on the server and until the browser has read what it keeps. */
  known: boolean;
  /** Puts a record on top. Call it when a record is opened. */
  visit: (record: Omit<RecentRecord, "at">) => void;
  pin: (id: string, pinned: boolean, kind?: string) => void;
  remove: (id: string, kind?: string) => void;
  /** Forgets all of them, as when somebody signs out. */
  clear: () => void;
}

/** Keeps the records that were open last, in the browser, for all its tabs. */
export function useRecentRecords(
  storageKey: string | undefined,
  { max = 20 }: UseRecentRecordsOptions = {},
): UseRecentRecordsReturn {
  const { value, setValue, forget, known } = useRemembered<RecentRecord[]>(storageKey, {
    defaultValue: nothing,
    parse: readRecords,
  });
  const change = useCallback(
    (make: (records: RecentRecord[]) => RecentRecord[]) =>
      setValue((last) => {
        let unpinned = 0;
        return newestFirst(make(last)).filter((record) => record.pinned || unpinned++ < max);
      }),
    [setValue, max],
  );
  const visit = useCallback(
    (record: Omit<RecentRecord, "at">) => {
      if (safeUrl(record.href) === null) return;
      change((last) => {
        const old = last.find((other) => keyOf(other) === keyOf(record));
        return [
          { ...record, pinned: record.pinned ?? old?.pinned, at: clock() },
          ...last.filter((other) => other !== old),
        ];
      });
    },
    [change],
  );
  const pin = useCallback(
    (id: string, pinned: boolean, kind?: string) =>
      change((last) =>
        last.map((record) => (is(record, id, kind) ? { ...record, pinned } : record)),
      ),
    [change],
  );
  const remove = useCallback(
    (id: string, kind?: string) => change((last) => last.filter((record) => !is(record, id, kind))),
    [change],
  );
  return { records: newestFirst(value), known, visit, pin, remove, clear: forget };
}

export interface RecentRecordsOwnProps {
  /** The records, when the app keeps them. Without them they come from `storageKey`. */
  records?: readonly RecentRecord[] | undefined;
  /** Where the browser keeps them, as `useRecentRecords` does. */
  storageKey?: string | undefined;
  /** How many that aren't pinned are kept under `storageKey`. Default 20. */
  max?: number | undefined;
  /** The record that is open now, which isn't listed: its `id`, with its kind where two may share one. */
  current?: string | { id: string; kind: string } | undefined;
  /** A label and an icon for each kind. */
  kinds?: Readonly<Record<string, { label: string; icon?: ReactNode }>> | undefined;
  /** Called when one is pinned or unpinned. With `records`, without it there is no pin. */
  onPinnedChange?: ((id: string, pinned: boolean, record: RecentRecord) => void) | undefined;
  /** Called when one is removed. With `records`, without it there is no cross. */
  onRemove?: ((id: string, record: RecentRecord) => void) | undefined;
  /** A button that opens them, or a list in the page. Default "popover". */
  variant?: "popover" | "list" | undefined;
  /** The size of the rows and the button. Default "md". */
  size?: "sm" | "md" | undefined;
  /** For the numbers and times. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** What the age of a record is counted from. Default: the clock. */
  now?: InstantLike | undefined;
  /** The words. Default: English. */
  labels?: Partial<RecentRecordsLabels> | undefined;
}

export type RecentRecordsProps = RecentRecordsOwnProps &
  Omit<PartProps<"div">, keyof RecentRecordsOwnProps | "children">;

/** The records that were open last, of all kinds, with the pinned ones on top and a search. */
export const RecentRecords = forwardRef<HTMLElement, RecentRecordsProps>(function RecentRecords(
  {
    records: given,
    storageKey,
    max = 20,
    current,
    kinds,
    onPinnedChange,
    onRemove,
    variant = "popover",
    size = "md",
    locale: ownLocale,
    now,
    labels: words,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const labels = { ...english, ...words };
  const kept = useRecentRecords(given ? undefined : storageKey, { max });
  const all = given ? newestFirst(given) : kept.records;
  const own = !given && storageKey !== undefined;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const pin =
    own || onPinnedChange
      ? (record: RecentRecord, pinned: boolean) => {
          if (own) kept.pin(record.id, pinned, record.kind);
          onPinnedChange?.(record.id, pinned, record);
        }
      : undefined;
  const remove =
    own || onRemove
      ? (record: RecentRecord) => {
          if (own) kept.remove(record.id, record.kind);
          onRemove?.(record.id, record);
        }
      : undefined;

  const here = typeof current === "string" ? { id: current, kind: undefined } : current;
  const list = (inPopup: boolean) => (
    <RecordList
      records={all.filter(
        (record) => !(here && is(record, here.id, here.kind)) && safeUrl(record.href) !== null,
      )}
      known={given !== undefined || storageKey === undefined || kept.known}
      kinds={kinds}
      pin={pin}
      remove={remove}
      size={size}
      locale={locale}
      now={now}
      labels={labels}
      query={query}
      onQuery={setQuery}
      onFollow={inPopup ? () => setOpen(false) : undefined}
    />
  );

  return usePart(
    "div",
    "recent-records",
    cn("min-w-0", variant === "popover" && "inline-block"),
    {
      ...props,
      children:
        variant === "list" ? (
          list(false)
        ) : (
          <ResponsivePopover
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (next) setQuery("");
            }}
          >
            <ResponsivePopoverTrigger
              render={
                <Button variant="outline" size={size}>
                  <HistoryIcon aria-hidden="true" />
                  {labels.button}
                </Button>
              }
            />
            <ResponsivePopoverContent size="md" closeLabel={labels.close}>
              <ResponsivePopoverHeader>
                <ResponsivePopoverTitle>{labels.title}</ResponsivePopoverTitle>
              </ResponsivePopoverHeader>
              <ResponsivePopoverBody className="max-h-96 overflow-y-auto">
                {list(true)}
              </ResponsivePopoverBody>
            </ResponsivePopoverContent>
          </ResponsivePopover>
        ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant, "data-size": size },
  );
});

interface ListProps {
  records: readonly RecentRecord[];
  known: boolean;
  kinds: RecentRecordsOwnProps["kinds"];
  pin: ((record: RecentRecord, pinned: boolean) => void) | undefined;
  remove: ((record: RecentRecord) => void) | undefined;
  size: "sm" | "md";
  locale: Intl.LocalesArgument;
  now: InstantLike | undefined;
  labels: RecentRecordsLabels;
  query: string;
  onQuery: (query: string) => void;
  onFollow: (() => void) | undefined;
}

const ring =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** A component of its own, so that the focus is looked after inside the popup too. */
function RecordList({
  records,
  known,
  kinds,
  pin,
  remove,
  size,
  locale,
  now,
  labels,
  query,
  onQuery,
  onFollow,
}: ListProps) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const { announce, region } = useAnnounce();
  // Where the focus is, so that it can be given to what takes its place.
  const at = useRef<{ key: string; part: string; index: number } | null>(null);

  const hits = records.filter(
    (record) =>
      query.trim() === "" ||
      matchScore(record.title, query, [record.detail ?? "", kinds?.[record.kind]?.label ?? ""]) !==
        null,
  );
  const groups = [
    { name: "pinned", title: labels.pinned, rows: hits.filter((record) => record.pinned) },
    { name: "lately", title: labels.lately, rows: hits.filter((record) => !record.pinned) },
  ].filter((group) => group.rows.length > 0);
  const shown = groups.flatMap((group) => group.rows);

  useFocusHandover(root, {}, () => {
    const element = root.current;
    const last = at.current;
    if (!element || !last) return null;
    const rows = [...element.querySelectorAll<HTMLElement>("[data-slot=recent-records-row]")];
    const same = rows.find((row) => row.dataset.key === last.key);
    // A row that moved keeps the same control. Where it is gone, the next row's link: never its
    // button, which a held key would press at once.
    const row = same ?? rows[Math.min(last.index, rows.length - 1)];
    return (
      row?.querySelector<HTMLElement>(`[data-part="${same ? last.part : "link"}"]`) ??
      element.querySelector<HTMLElement>("input, [data-slot=recent-records-empty]")
    );
  });

  const count = hits.length;
  const written = new Intl.NumberFormat(locale).format(count);
  const found = query.trim() === "" ? "" : count === 0 ? labels.none : labels.found(written, count);
  const asked = useRef(query);
  useEffect(() => {
    // Only for a search: that one was removed has been said already.
    if (asked.current !== query) announce(found);
    asked.current = query;
  }, [query, found, announce]);

  const press = (event: MouseEvent, run: () => void, said: string) => {
    // The second half of a double press lands on what has moved under the pointer.
    if (event.detail > 1) return;
    run();
    announce(said);
  };

  return (
    <div ref={root} data-slot="recent-records-body" className="flex min-w-0 flex-col gap-3">
      {!known ? (
        <SkeletonText lines={3} size="sm" aria-hidden="true" />
      ) : records.length === 0 ? (
        <p
          data-slot="recent-records-empty"
          tabIndex={-1}
          className={cn("rounded-sm text-muted-foreground text-sm", ring)}
        >
          {labels.empty}
        </p>
      ) : (
        <>
          <Input
            type="search"
            size={size}
            aria-label={labels.search}
            placeholder={labels.search}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
          />
          {count === 0 && (
            <p data-slot="recent-records-none" className="text-muted-foreground text-sm">
              {labels.none}
            </p>
          )}
          {groups.map((group) => (
            <div key={group.name} data-slot="recent-records-group" className="flex flex-col gap-1">
              <p
                data-slot="recent-records-note"
                id={`${id}-${group.name}`}
                className="font-medium text-muted-foreground text-xs"
              >
                {group.title}
              </p>
              <ul
                data-slot="recent-records-list"
                aria-labelledby={`${id}-${group.name}`}
                className="flex flex-col gap-0.5"
              >
                {group.rows.map((record) => {
                  const key = keyOf(record);
                  const kind = kinds?.[record.kind];
                  const index = shown.indexOf(record);
                  const about = `${id}-about-${index}`;
                  return (
                    <li
                      key={key}
                      data-slot="recent-records-row"
                      data-key={key}
                      className="flex min-w-0 items-start gap-1"
                      // Which of its controls has the focus.
                      onFocus={(event) => {
                        const part = (event.target as HTMLElement).dataset.part;
                        if (part) at.current = { key, part, index };
                      }}
                    >
                      <a
                        data-slot="recent-records-link"
                        href={safeUrl(record.href)?.href}
                        data-part="link"
                        onClick={(event) => {
                          // Not for a new tab, which leaves the list where it is.
                          if (!(event.metaKey || event.ctrlKey || event.shiftKey)) onFollow?.();
                        }}
                        aria-describedby={about}
                        className={cn(
                          "flex min-w-0 flex-auto items-start gap-2 rounded-md px-2 hover:bg-muted",
                          size === "sm" ? "min-h-8 py-1 text-sm" : "min-h-10 py-1.5 text-sm",
                          ring,
                        )}
                      >
                        {kind?.icon && (
                          <span
                            data-slot="recent-records-text"
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 [&>svg]:size-4"
                          >
                            {kind.icon}
                          </span>
                        )}
                        <span
                          data-slot="recent-records-text"
                          className="min-w-0 font-medium wrap-anywhere"
                        >
                          <bdi>{record.title}</bdi>
                        </span>
                      </a>
                      <span data-slot="recent-records-text" id={about} className="sr-only">
                        {[kind?.label, record.detail].filter(Boolean).join(", ")}
                      </span>
                      <span
                        data-slot="recent-records-text"
                        className="flex shrink-0 flex-col items-end text-muted-foreground text-xs"
                      >
                        <span aria-hidden="true">{kind?.label}</span>
                        <RelativeTime value={record.at} locale={locale} now={now} />
                      </span>
                      {pin && (
                        <IconButton
                          size="xs"
                          label={labels.pin(record.title)}
                          aria-pressed={record.pinned === true}
                          aria-describedby={about}
                          data-part="pin"
                          onClick={(event) =>
                            press(
                              event,
                              () => pin(record, !record.pinned),
                              (record.pinned ? labels.wasUnpinned : labels.wasPinned)(record.title),
                            )
                          }
                        >
                          <PinIcon
                            data-slot="recent-records-icon"
                            className={cn(record.pinned && "fill-current")}
                          />
                        </IconButton>
                      )}
                      {remove && (
                        <IconButton
                          size="xs"
                          label={labels.remove(record.title)}
                          aria-describedby={about}
                          data-part="remove"
                          onClick={(event) =>
                            press(event, () => remove(record), labels.wasRemoved(record.title))
                          }
                        >
                          <XIcon />
                        </IconButton>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </>
      )}
      {region}
    </div>
  );
}
