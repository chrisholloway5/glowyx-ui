import { formatDate } from "./date-format.js";
import { tabbableIn } from "./tabbable.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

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

export const draftNoticeWords: DraftNoticeLabels = {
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

/** The moment in milliseconds, or `null` for what can't be read, which mustn't take the page down. */
export function stampOf(value: InstantLike): number | null {
  try {
    const ms = Number(epochOf(value));
    // Four digits of a year, as more can't be written.
    return ms > -62e12 && ms < 253e12 ? ms : null;
  } catch {
    return null;
  }
}

/** "Tuesday, 14:20" for the last six days, "2 Mar, 8:00" before, with the year of another one. */
export function draftTime(
  savedAt: InstantLike,
  {
    locale,
    timeZone,
    now,
  }: {
    locale?: Intl.LocalesArgument | undefined;
    timeZone: TimeZoneId;
    now?: InstantLike | undefined;
  },
): string {
  const then = stampOf(savedAt);
  if (then === null) return String(savedAt);
  const wall = toWallTime(then, timeZone);
  const current = (now === undefined ? null : stampOf(now)) ?? Date.now();
  // The clock of a server may be ahead a little.
  const near = Math.abs(current - then) < 6 * 86_400_000;
  const isOtherYear = wall.slice(0, 4) !== toWallTime(current, timeZone).slice(0, 4);
  // Written apart, as some languages put no comma between a day and a time.
  const day = formatDate(wall, {
    locale,
    parts: near
      ? { weekday: "long" }
      : { day: "numeric", month: "short", ...(isOtherYear && { year: "numeric" }) },
  });
  const time = formatDate(wall, { locale, parts: { hour: "numeric", minute: "2-digit" } });
  return `${day}, ${time}`;
}

/** What a refusal says, else the words given. */
export function messageOf(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : fallback;
}

/** Runs it, tells once how it ended, with what it was refused with, and says whether it still runs. */
export function follow(run: () => unknown, onEnd: (error?: unknown) => void): boolean {
  try {
    const answer = run();
    if (answer instanceof Promise) {
      answer.then(
        () => onEnd(),
        (error) => onEnd(error ?? true),
      );
      return true;
    }
  } catch (error) {
    onEnd(error ?? true);
    return false;
  }
  onEnd();
  return false;
}

const textual =
  "textarea:not([readonly]),input:not([readonly],[type=hidden],[type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=file])";

/** Where to go on in a form: its first empty field, else its first field, else its first stop. */
export function fieldToGoOnIn(box: Element): HTMLElement | null {
  const stops = tabbableIn(box);
  const fields = stops.filter((stop) => stop.matches(textual)) as HTMLInputElement[];
  return fields.find(({ value }) => value === "") ?? fields[0] ?? stops[0] ?? null;
}

/** Tells one save of one draft from another, however its time is written. */
export const keyOf = (draft: { savedAt: string | number | Date; id?: string | undefined }) =>
  `${draft.id ?? ""} ${stampOf(draft.savedAt) ?? draft.savedAt}`;

/** What there is to offer, the newest first. */
export const listOf = <Draft extends { savedAt: InstantLike }>(
  draft: Draft | null,
  drafts: readonly Draft[] = [],
): readonly Draft[] =>
  drafts.length > 0
    ? [...drafts].sort((a, b) => (stampOf(b.savedAt) ?? 0) - (stampOf(a.savedAt) ?? 0))
    : draft
      ? [draft]
      : [];

/** The sentence. Among several, the line above has said that they are unfinished drafts. */
export function headingOf(
  words: DraftNoticeLabels,
  by: string | undefined,
  when: string,
  isOneOfMany: boolean,
): string {
  if (by) return words.theirs(by, when);
  return isOneOfMany ? when : words.found(when);
}
