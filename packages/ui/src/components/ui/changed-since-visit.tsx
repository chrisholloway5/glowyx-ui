"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { dayText, stampOf } from "../../lib/stamp-text.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";

export interface ChangedSinceVisitLabels {
  /** The bar's name. Default "Changes since 28 April". */
  group: (since: string) => string;
  /** Default "4 changes since 28 April". */
  count: (count: number, since: string) => string;
  /** Default "Nothing has changed since 28 April". */
  none: (since: string) => string;
  /** In a part. Default "Changed on 3 May by Ana", or without "by". */
  changed: (date: string, by: string | undefined) => string;
  /** After Next. Default "2 of 4, Address, changed on 3 May by Ana". */
  place: (at: number, count: number, label: string, date: string, by: string | undefined) => string;
  /** Default "Previous change". */
  previous: string;
  /** Default "Next change". */
  next: string;
  /** Default "Mark all as seen". */
  markSeen: string;
  /** The same button afterwards. Default "All seen". */
  seen: string;
}

const by = (name: string | undefined) => (name ? ` by ${name}` : "");

const english: ChangedSinceVisitLabels = {
  group: (since) => `Changes since ${since}`,
  count: (count, since) => `${count} ${count === 1 ? "change" : "changes"} since ${since}`,
  none: (since) => `Nothing has changed since ${since}`,
  changed: (date, who) => `Changed on ${date}${by(who)}`,
  place: (at, count, label, date, who) =>
    `${at} of ${count}, ${label}, changed on ${date}${by(who)}`,
  previous: "Previous change",
  next: "Next change",
  markSeen: "Mark all as seen",
  seen: "All seen",
};

interface Entry {
  key: object;
  label: string;
  by: string | undefined;
  at: number;
  element: HTMLElement | null;
}

/**
 * When the reader was last here, by the clock of the device, and the newest change that was on the
 * page then, by the clock of whoever wrote it. The two clocks may differ by minutes, so what has
 * changed since goes by the second.
 */
type Visit = readonly [at: number, newest: number];

const readVisit = (raw: unknown): Visit | undefined => {
  if (!Array.isArray(raw) || raw.length !== 2) return undefined;
  const isVisit = raw.every((ms) => typeof ms === "number" && stampOf(ms) !== null);
  return isVisit ? (raw as unknown as Visit) : undefined;
};

const DAY = 86_400_000;

interface Around {
  /** `null` on the first visit, and `undefined` until it is known. */
  visit: Visit | null | undefined;
  /** Up to when everything has been seen. */
  seenAt: number | null;
  words: ChangedSinceVisitLabels;
  day: (at: number) => string;
  put: (key: object, entry: Entry | null) => void;
  /** Those that have changed, in the order of the page as it is now. */
  entries: () => Entry[];
  markSeen: () => void;
}

const Context = createContext<Around | null>(null);

const byPlace = (a: Entry, b: Entry) =>
  a.element && b.element && a.element.compareDocumentPosition(b.element) & 4 ? -1 : 1;

export interface ChangedSinceVisitOwnProps {
  /** When the reader was last here, from your server. Default: what the device remembers. */
  lastVisit?: string | number | Date | null | undefined;
  /** The record, to keep its visit on the device under. Default: none. */
  rememberKey?: string | undefined;
  /** Called with the time when everything has counted as seen. Default: none. */
  onSeen?: ((at: number) => void) | undefined;
  /** `"press"` counts it as seen only after "Mark all as seen", but for the first visit. Default `"visit"`. */
  seenAfter?: "visit" | "press" | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  timeZone?: TimeZoneId | undefined;
  /** The time now, for a page from a server and for tests. Default: the clock. */
  now?: InstantLike | undefined;
  /** Its words, for another language. Default: English. */
  labels?: Partial<ChangedSinceVisitLabels> | undefined;
}

export type ChangedSinceVisitProps = ChangedSinceVisitOwnProps &
  Omit<PartProps<"div">, keyof ChangedSinceVisitOwnProps>;

/**
 * Remembers when this reader last saw the page and marks the parts that have changed since. It
 * compares no texts: each ChangedPart says when it changed.
 */
export const ChangedSinceVisit = forwardRef<HTMLDivElement, ChangedSinceVisitProps>(
  function ChangedSinceVisit(
    {
      lastVisit,
      rememberKey,
      onSeen,
      seenAfter = "visit",
      locale: ownLocale,
      timeZone: ownZone,
      now,
      labels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...english, ...labels };
    const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
    const stored = useRemembered<Visit | null>(
      rememberKey ? `glowyx-visit:${rememberKey}` : undefined,
      { defaultValue: null, parse: readVisit },
    );

    // Read once for each record: what is stored next, here or in another tab, takes no mark away.
    // Without a key and without a time it isn't known yet: it may still be on its way.
    const last = stampOf(lastVisit);
    const given: Visit | null = last === null ? null : [last, last];
    const known = rememberKey && stored.known ? stored.value : undefined;
    const found = lastVisit !== undefined ? given : known;
    const [kept, setKept] = useState({ key: rememberKey, visit: found });
    const [seenAt, setSeenAt] = useState<number | null>(null);
    let { visit } = kept;
    if (kept.key !== rememberKey || visit === undefined) {
      visit = found;
      if (kept.key !== rememberKey || found !== undefined) {
        setKept({ key: rememberKey, visit });
        if (kept.key !== rememberKey) setSeenAt(null);
      }
    }

    const [list] = useState(() => new Map<object, Entry>());
    const [version, setVersion] = useState(0);
    const put = useStableCallback((key: object, entry: Entry | null) => {
      if (entry) list.set(key, entry);
      else list.delete(key);
      setVersion((before) => before + 1);
    });

    /** The newest change on the page up to a time. */
    const newestUpTo = (limit: number) =>
      Math.max(...[...list.values()].map(({ at }) => at).filter((at) => at <= limit));
    const clock = () => stampOf(now) ?? Date.now();
    const visited = useRef<{ key: string | undefined; at: number; newest: number } | null>(null);
    const see = useStableCallback((isNow: boolean) => {
      const here = visited.current;
      const isFirst = isNow || here === null || here.key !== rememberKey;
      const at = isFirst ? clock() : here.at;
      // A clock may be behind, but not by a day: what is planned for later hides nothing until then.
      const newest = isFirst ? newestUpTo(at + DAY) : Math.max(here.newest, newestUpTo(at));
      if (!isFirst && newest === here.newest) return;
      visited.current = { key: rememberKey, at, newest };
      // Where nothing says when it changed, there is only the clock to go by.
      const upTo = Number.isFinite(newest) ? newest : at;
      if (rememberKey) stored.setValue([at, upTo]);
      if (isFirst) onSeen?.(Math.max(at, upTo));
    });
    // The first visit counts in any case: with nothing marked there is nothing to press.
    const counts = visit === null || (visit !== undefined && seenAfter === "visit");
    // Again for each part that comes: it may only have been loaded a moment later.
    // biome-ignore lint/correctness/useExhaustiveDependencies: the same visit, with more on the page
    useEffect(() => {
      if (counts) see(false);
    }, [counts, rememberKey, version, see]);

    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    useFocusHandover(root, version, () =>
      root.current?.querySelector<HTMLElement>("[data-slot=changed-bar]"),
    );

    const around: Around = {
      visit,
      seenAt,
      words,
      day: (at) => dayText(at, { locale, timeZone, now }),
      put,
      entries: () => [...list.values()].filter(({ at }) => visit && at > visit[1]).sort(byPlace),
      markSeen: () => {
        // By what is there, not by the clock: something new may be older than that.
        setSeenAt(newestUpTo(Number.POSITIVE_INFINITY));
        see(true);
      },
    };

    const element = usePart(
      "div",
      "changed-since-visit",
      "flex min-w-0 flex-col gap-3",
      { ...props, children },
      ref as ForwardedRef<HTMLElement>,
    );
    return <Context.Provider value={around}>{element}</Context.Provider>;
  },
);

export interface ChangedPartOwnProps {
  /** Its name among the parts, once. */
  id: string;
  /** When it last changed. Default: never. */
  changedAt?: string | number | Date | null | undefined;
  /** Who changed it. Default: not said. */
  by?: string | undefined;
  /** What it is called in the bar. Default: its id. */
  label?: string | undefined;
}

export type ChangedPartProps = ChangedPartOwnProps &
  Omit<PartProps<"div">, keyof ChangedPartOwnProps>;

/** A part of the page that says when it changed. */
export const ChangedPart = forwardRef<HTMLDivElement, ChangedPartProps>(function ChangedPart(
  { id, changedAt, by, label, children, ...props },
  forwardedRef,
) {
  const around = useContext(Context);
  const at = stampOf(changedAt);
  const visit = around?.visit;
  const changed = at !== null && Boolean(visit) && at > (visit as Visit)[1];
  const seen = changed && around?.seenAt !== null && at <= (around?.seenAt ?? 0);
  const element = useRef<HTMLElement>(null);
  const ref = useMergedRefs(element, forwardedRef);
  const [key] = useState(() => ({}));
  const put = around?.put;
  useEffect(() => {
    if (!put || at === null) return;
    put(key, { key, label: label ?? id, by, at, element: element.current });
    return () => put(key, null);
  }, [put, key, id, label, by, at]);

  return usePart(
    "div",
    "changed-part",
    cn(
      "relative min-w-0 scroll-mt-20 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    ),
    {
      ...props,
      children: (
        <>
          {changed && (
            <>
              {/* In the margin, so that nothing moves when it comes. A border stays in forced colours. */}
              <span
                data-slot="changed-mark"
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0 -start-2 border-primary border-s-2 transition-opacity motion-reduce:transition-none",
                  seen && "opacity-30",
                )}
              />
              <span data-slot="changed-changed-text" className="sr-only" suppressHydrationWarning>
                {around?.words.changed(around.day(at), by)}
              </span>
            </>
          )}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      tabIndex: changed ? -1 : undefined,
      "data-part": id,
      "data-changed": changed || undefined,
      "data-seen": seen || undefined,
    },
  );
});

export interface ChangedBarOwnProps {
  /** Stays at the top while the page scrolls. Default `false`. */
  sticky?: boolean | undefined;
}

export type ChangedBarProps = ChangedBarOwnProps & Omit<PartProps<"div">, keyof ChangedBarOwnProps>;

/** How many changes there are, with Next, Previous and "Mark all as seen". */
export const ChangedBar = forwardRef<HTMLDivElement, ChangedBarProps>(function ChangedBar(
  { sticky = false, ...props },
  ref,
) {
  const around = useContext(Context);
  const { announce, region } = useAnnounce({ delay: 100 });
  /** The part one is at, and where it was among the others, to go on from there without it. */
  const [current, setCurrent] = useState<{ key: object; at: number } | null>(null);
  const entries = around?.entries() ?? [];
  const words = around?.words ?? english;
  const day = around?.visit ? around.day(around.visit[0]) : "";
  const unseen = entries.some((entry) => entry.at > (around?.seenAt ?? Number.NEGATIVE_INFINITY));
  const placeIn = (all: readonly Entry[]) => all.findIndex(({ key }) => key === current?.key);
  const place = placeIn(entries);
  const line = (all: readonly Entry[], at: number) => {
    const { label, at: time, by: who } = all[at] as Entry;
    return words.place(at + 1, all.length, label, around?.day(time) ?? "", who);
  };

  const go = (step: 1 | -1) => {
    // Sorted again: the parts may have changed places since this was drawn.
    const all = around?.entries() ?? [];
    const found = placeIn(all);
    const before = Math.min(current?.at ?? 0, all.length);
    const to = found >= 0 ? found + step : step > 0 ? before : before - 1;
    const at = (to + all.length) % all.length;
    const entry = all[at];
    if (!entry) return;
    setCurrent({ key: entry.key, at });
    entry.element?.focus();
    announce(line(all, at));
  };

  const element = usePart(
    "div",
    "changed-bar",
    cn(
      "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card px-3 py-2 text-card-foreground text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      sticky && "sticky top-0 z-10",
    ),
    {
      ...props,
      children: (
        <>
          <span
            data-slot="changed-bar-text"
            className="wrap-anywhere min-w-0 flex-auto"
            suppressHydrationWarning
          >
            {entries.length > 0 ? words.count(entries.length, day) : words.none(day)}
            {place >= 0 && (
              <span data-slot="changed-bar-at" className="block text-muted-foreground">
                {line(entries, place)}
              </span>
            )}
          </span>
          {entries.length > 0 && (
            <span data-slot="changed-bar-actions" className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={() => go(-1)}>
                {words.previous}
              </Button>
              <Button size="sm" variant="outline" onClick={() => go(1)}>
                {words.next}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!unseen}
                focusableWhenDisabled
                onClick={around?.markSeen}
              >
                {unseen ? words.markSeen : words.seen}
              </Button>
            </span>
          )}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    // The server may write the day in another way.
    { role: "group", "aria-label": words.group(day), tabIndex: -1, suppressHydrationWarning: true },
  );
  // Nothing on the first visit, nor while the device's memory is read.
  return around?.visit ? element : null;
});
