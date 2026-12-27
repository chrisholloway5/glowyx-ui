"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDate } from "../../lib/date-format.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "./menu.js";

export interface DraftNoticeDraft {
  savedAt: string | number | Date;
  /** Whose it is, when it isn't the reader's. */
  by?: string | undefined;
  /** The record has changed since the draft was begun. */
  outdated?: boolean | undefined;
  /** How many changes it holds. */
  changes?: number | undefined;
}

export interface DraftNoticeListDraft extends DraftNoticeDraft {
  id: string;
  title?: string | undefined;
}

export interface DraftNoticeLabels {
  /** The region's name. Default "Unfinished draft". */
  region: string;
  /** Default "You have an unfinished draft from Tuesday, 14:20". */
  found: (when: string) => string;
  /** Default "Ben’s draft from Tuesday, 14:20". */
  theirs: (name: string, when: string) => string;
  /** With several. Default "3 unfinished drafts". */
  several: (count: number) => string;
  /** Default "3 changes". */
  changes: (count: number) => string;
  /** Default "The record has changed since this draft was begun". */
  outdated: string;
  /** Default "Go on with it". */
  continue: string;
  /** Default "See what differs". */
  compare: string;
  /** Default "Throw it away". */
  discard: string;
  /** Said of each button. Default "draft from Tuesday, 14:20". */
  draftFrom: (when: string) => string;
  /** Default "Draft from Tuesday, 14:20 thrown away". */
  thrown: (when: string) => string;
  /** Default "Undo". */
  undo: string;
  /** The menu's button. Default "Choose a draft". */
  choose: string;
  /** Default "That didn’t work. Try again.". */
  failed: string;
}

const english: DraftNoticeLabels = {
  region: "Unfinished draft",
  found: (when) => `You have an unfinished draft from ${when}`,
  theirs: (name, when) => `${name}’s draft from ${when}`,
  several: (count) => `${count} unfinished drafts`,
  changes: (count) => `${count} ${count === 1 ? "change" : "changes"}`,
  outdated: "The record has changed since this draft was begun",
  continue: "Go on with it",
  compare: "See what differs",
  discard: "Throw it away",
  draftFrom: (when) => `draft from ${when}`,
  thrown: (when) => `Draft from ${when} thrown away`,
  undo: "Undo",
  choose: "Choose a draft",
  failed: "That didn’t work. Try again.",
};

// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing must fit too.
type Answer = void | Promise<unknown>;
type Handler = (id?: string) => Answer;

export interface DraftNoticeOwnProps {
  /** The draft, or `null` for none. */
  draft: DraftNoticeDraft | null;
  /** Several drafts, chosen from a menu. Default: none. */
  drafts?: readonly DraftNoticeListDraft[] | undefined;
  /** Goes on with a draft. With a promise it is busy until that settles. */
  onContinue: Handler;
  /** Shows what differs. Without it there is no button. Default: none. */
  onCompare?: ((id?: string) => void) | undefined;
  /** Throws a draft away, once, after the time to undo. */
  onDiscard: Handler;
  /** Milliseconds to undo. Default `8000`. */
  undoMs?: number | undefined;
  /** `"bar"` goes across the width. Default `"inline"`. */
  variant?: "inline" | "bar" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Where the focus goes when the notice is gone. Default: the first empty field beside it. */
  finalFocus?: RefObject<HTMLElement | null> | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  timeZone?: TimeZoneId | undefined;
  /** The time now, for a page from a server and for tests. Default: the clock. */
  now?: InstantLike | undefined;
  /** Its words, for another language. Default: English. */
  labels?: Partial<DraftNoticeLabels> | undefined;
}

export type DraftNoticeProps = DraftNoticeOwnProps &
  Omit<PartProps<"section">, keyof DraftNoticeOwnProps | "children">;

const textual =
  "textarea:not([readonly]),input:not([readonly],[type=hidden],[type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=file])";

const keyOf = (draft: DraftNoticeDraft & { id?: string }) =>
  `${draft.id ?? ""} ${String(draft.savedAt)}`;

/** The moment in milliseconds, or `null` for what can't be read, which mustn't take the page down. */
function stampOf(value: InstantLike): number | null {
  try {
    const ms = Number(epochOf(value));
    return Number.isFinite(ms) ? ms : null;
  } catch {
    return null;
  }
}

/** One that was pressed: the handler and what it acts on are those of that moment. */
interface Thrown {
  id: string | undefined;
  key: string;
  when: string;
  until: number;
  run: Handler;
}

function messageOf(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : fallback;
}

const apart = { position: "fixed" } as const;

/**
 * Says that a record has an unfinished draft, and goes on with it, shows what differs or throws it
 * away, which can be undone for a while. It saves no drafts: that is `useDraft`.
 */
export const DraftNotice = forwardRef<HTMLElement, DraftNoticeProps>(function DraftNotice(
  {
    draft,
    drafts,
    onContinue,
    onCompare,
    onDiscard,
    undoMs = 8_000,
    variant = "inline",
    size = "md",
    finalFocus,
    locale: ownLocale,
    timeZone: ownZone,
    now,
    labels,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const { announce, region } = useAnnounce({ delay: 100 });

  const all: readonly (DraftNoticeDraft & { id?: string; title?: string })[] = drafts?.length
    ? [...drafts].sort((a, b) => (stampOf(b.savedAt) ?? 0) - (stampOf(a.savedAt) ?? 0))
    : draft
      ? [draft]
      : [];
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  /** Thrown away and done: not shown again while the app still lists it. */
  const [gone, setGone] = useState<readonly string[]>([]);
  const offered = all.filter((one) => !gone.includes(keyOf(one)));
  const shown = offered.find(({ id }) => id !== undefined && id === chosen) ?? offered[0];
  const key = shown ? keyOf(shown) : null;

  /** "Tuesday, 14:20" for the last six days, "2 Mar, 08:00" before. */
  const when = (savedAt: InstantLike) => {
    const then = stampOf(savedAt);
    if (then === null) return String(savedAt);
    const wall = toWallTime(then, timeZone);
    const current = Number(now === undefined ? Date.now() : epochOf(now));
    const near = current - then < 6 * 86_400_000;
    // Written apart, as some languages put no comma between a day and a time.
    const day = formatDate(wall, {
      locale,
      parts: near ? { weekday: "long" } : { day: "numeric", month: "short" },
    });
    const time = formatDate(wall, { locale, parts: { hour: "numeric", minute: "2-digit" } });
    return `${day}, ${time}`;
  };

  const [thrown, setThrown] = useState<Thrown | null>(null);
  /** Its time is over and the app is at it: nothing more to undo, nothing else to show. */
  const [sending, setSending] = useState<Thrown | null>(null);
  /** What goes on, and what failed, each by the draft it is about. */
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const turn = useRef(0);
  const running = useRef<string | null>(null);
  const pending = useRef<Thrown | null>(null);

  /** Throws it away for good, once. */
  const commit = useStableCallback(() => {
    const what = pending.current;
    if (!what) return;
    pending.current = null;
    setThrown(null);
    const settle = (failed: unknown) => {
      if (failed === undefined) setGone((last) => [...last, what.key]);
      else setFailure({ key: what.key, message: messageOf(failed, words.failed) });
      setSending(null);
    };
    setSending(what);
    try {
      const answer = what.run(what.id);
      if (answer instanceof Promise)
        answer.then(
          () => settle(undefined),
          (error) => settle(error ?? true),
        );
      else settle(undefined);
    } catch (error) {
      settle(error);
    }
  });

  const { pause, resume } = useDeadline(thrown ? thrown.until : null, { onExpire: commit });

  // What was thrown away is no longer there: finish it. A newer save of it is work to keep.
  const stale = thrown !== null && !offered.some((one) => keyOf(one) === thrown.key);
  const savedAnew =
    stale &&
    offered.some((one) => (one.id ?? "") === (thrown?.id ?? "") || thrown?.id === undefined);
  useEffect(() => {
    if (!stale) return;
    if (savedAnew) {
      pending.current = null;
      setThrown(null);
    } else commit();
  }, [stale, savedAnew, commit]);

  useEffect(() => {
    window.addEventListener("pagehide", commit);
    return () => {
      window.removeEventListener("pagehide", commit);
      commit();
    };
  }, [commit]);

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const hover = useRef(false);
  const focus = useRef(false);
  const still = () => (hover.current || focus.current ? pause() : resume());

  /** The place that stands when the notice is gone, and whether the focus is in it. */
  const place = useRef<Element | null>(null);
  const undid = useRef(false);
  const holds = useRef(false);
  const leave = useStableCallback(() => {
    const target =
      finalFocus?.current ??
      (() => {
        const box = place.current;
        if (!box) return null;
        const stops = tabbableIn(box);
        const fields = stops.filter((stop) => stop.matches(textual)) as HTMLInputElement[];
        return fields.find(({ value }) => value === "") ?? fields[0] ?? stops[0] ?? null;
      })();
    target?.focus();
  });

  const away = sending ?? (stale ? null : thrown);
  const view = away ? "thrown" : shown ? "draft" : null;
  const before = useRef(view);
  useEffect(() => {
    const was = before.current;
    if (was === view) return;
    before.current = view;
    const element = root.current;
    if (!holds.current) return;
    const { activeElement, body } = document;
    if (element?.contains(activeElement) || (activeElement && activeElement !== body)) return;
    if (view === null) {
      holds.current = false;
      leave();
      return;
    }
    // After Undo, back to the button it came from. Otherwise to the words, never to a button that runs
    // something: a held Enter would do it unread.
    const undone = was === "thrown" && undid.current;
    undid.current = false;
    const to = view === "thrown" ? "[data-first]" : undone ? "[data-back]" : "[data-words]";
    element?.querySelector<HTMLElement>(to)?.focus();
  });
  // Undo takes the focus over from the button that began it.
  useEffect(() => {
    if (thrown && holds.current) root.current?.querySelector<HTMLElement>("[data-first]")?.focus();
  }, [thrown]);
  useEffect(() => {
    place.current = root.current?.closest("form") ?? root.current?.parentElement ?? place.current;
  });

  // Another draft stands under the button that has the focus: to its words, so that it is read first.
  const last = useRef(key);
  useEffect(() => {
    const was = last.current;
    last.current = key;
    if (was === null || key === null || was === key || view !== "draft") return;
    if (
      document.activeElement?.closest("[data-acts]") &&
      root.current?.contains(document.activeElement)
    ) {
      root.current.querySelector<HTMLElement>("[data-words]")?.focus();
    }
  });

  const later = () => {
    if (!shown || key === null || running.current === key) return;
    const id = shown.id;
    running.current = key;
    turn.current += 1;
    const mine = turn.current;
    setFailure(null);
    const done = (error?: unknown) => {
      running.current = null;
      // Of an older draft, or of one that has gone: nothing to say.
      if (mine !== turn.current || root.current === null) return setBusy(null);
      setBusy(null);
      if (error !== undefined) {
        const message = messageOf(error, words.failed);
        setFailure({ key, message });
        announce(message);
        return;
      }
      if (root.current.contains(document.activeElement)) leave();
    };
    let answer: Answer;
    try {
      answer = onContinue(id);
    } catch (error) {
      return done(error);
    }
    if (!(answer instanceof Promise)) return done();
    setBusy(key);
    answer.then(
      () => done(),
      (error) => done(error ?? true),
    );
  };
  // Another draft: what runs is not about it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each other draft
  useEffect(() => {
    turn.current += 1;
  }, [key]);

  const description = shown ? when(shown.savedAt) : "";
  const about = words.draftFrom(description);
  const action = (label: string) => ({
    size: "sm" as const,
    "aria-label": `${label}, ${about}`,
    className: "h-auto min-h-8 whitespace-normal py-1",
  });
  const tone = shown?.outdated && view === "draft" ? "warning" : "info";
  const title = (shown as { title?: string } | undefined)?.title;
  // Among several, the line above has said that they are unfinished drafts.
  const heading = shown
    ? shown.by
      ? words.theirs(shown.by, description)
      : offered.length > 1
        ? description
        : words.found(description)
    : "";

  const children = view && (
    <>
      <span data-slot="draft-notice-status" style={apart}>
        {region}
      </span>
      {away ? (
        <>
          <p data-slot="draft-notice-thrown" className="wrap-anywhere m-0 min-w-0 flex-1">
            {words.thrown(away.when)}
          </p>
          <Button
            {...action(words.undo)}
            aria-label={`${words.undo}, ${words.draftFrom(away.when)}`}
            variant="outline"
            data-first=""
            disabled={!thrown}
            focusableWhenDisabled
            onClick={(event) => {
              if (event.detail > 1) return;
              undid.current = true;
              pending.current = null;
              setThrown(null);
            }}
          >
            {words.undo}
          </Button>
        </>
      ) : (
        shown && (
          <>
            <div data-slot="draft-notice-text" className="flex min-w-0 flex-1 basis-48 flex-col">
              {offered.length > 1 && (
                <span data-slot="draft-notice-count" className="font-medium">
                  {words.several(offered.length)}
                </span>
              )}
              <span
                data-slot="draft-notice-sentence"
                data-words=""
                tabIndex={-1}
                className="wrap-anywhere rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              >
                {title && (
                  <>
                    <bdi>{title}</bdi>:{" "}
                  </>
                )}
                {heading}
                {shown.changes !== undefined && ` · ${words.changes(shown.changes)}`}
              </span>
              {shown.outdated && (
                <span data-slot="draft-notice-outdated" className="font-medium">
                  {words.outdated}
                </span>
              )}
              {failure?.key === key && (
                <span data-slot="draft-notice-error" className="text-destructive">
                  {failure?.message}
                </span>
              )}
            </div>
            <div data-slot="draft-notice-actions" className="flex flex-wrap items-center gap-1.5">
              {offered.length > 1 && (
                <Menu>
                  <MenuTrigger
                    render={<Button size="sm" variant="ghost" aria-label={words.choose} />}
                  >
                    <ChevronDownIcon
                      data-slot="draft-notice-chevron"
                      aria-hidden="true"
                      className="size-4"
                    />
                  </MenuTrigger>
                  <MenuContent>
                    <MenuRadioGroup
                      value={shown.id}
                      onValueChange={(id) => setChosen(id as string)}
                    >
                      {offered.map((one) => (
                        <MenuRadioItem key={one.id} value={one.id}>
                          {[one.title, when(one.savedAt)].filter(Boolean).join(", ")}
                        </MenuRadioItem>
                      ))}
                    </MenuRadioGroup>
                  </MenuContent>
                </Menu>
              )}
              <Button
                {...action(words.continue)}
                data-first=""
                data-acts=""
                loading={busy === key}
                focusableWhenDisabled
                onClick={(event) => {
                  // The second half of a double press may stand on the next draft.
                  if (event.detail < 2) later();
                }}
              >
                {words.continue}
              </Button>
              {onCompare && (
                <Button
                  {...action(words.compare)}
                  data-acts=""
                  variant="outline"
                  onClick={() => onCompare(shown.id)}
                >
                  {words.compare}
                </Button>
              )}
              {onDiscard && (
                <Button
                  {...action(words.discard)}
                  variant="ghost"
                  data-back=""
                  data-acts=""
                  disabled={busy === key}
                  onClick={(event) => {
                    if (event.detail > 1) return;
                    const what: Thrown = {
                      id: shown.id,
                      key: key as string,
                      when: description,
                      until: Date.now() + undoMs,
                      run: onDiscard,
                    };
                    pending.current = what;
                    setFailure(null);
                    setThrown(what);
                    announce(words.thrown(description));
                  }}
                >
                  {words.discard}
                </Button>
              )}
            </div>
          </>
        )
      )}
    </>
  );

  const element = usePart(
    "section",
    "draft-notice",
    cn(
      toneSurfaces.soft[tone],
      "relative flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 print:hidden",
      size === "sm" ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm",
      variant === "inline" ? "rounded-lg" : "w-full border-x-0",
    ),
    {
      ...props,
      children,
    },
    ref as ForwardedRef<HTMLElement>,
    {
      // A held Enter would go on to whatever comes under the focus next.
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
      },
      onPointerEnter: () => {
        hover.current = true;
        still();
      },
      onPointerLeave: () => {
        hover.current = false;
        still();
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        holds.current = true;
        // A press leaves a focus that doesn't show, and nobody reads there: the time goes on.
        focus.current = event.target.matches(":focus-visible");
        still();
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        // Where the focus went elsewhere, it stays there. A button that goes keeps the claim.
        if (event.relatedTarget) holds.current = false;
        focus.current = false;
        still();
      },
      "aria-label": words.region,
      "data-tone": tone,
      "data-variant": variant,
      "data-size": size,
    },
  );
  return view ? element : null;
});
