"use client";

import { cn } from "cn";
import { ChevronDownIcon, ChevronUpIcon, LocateFixedIcon, SearchIcon, XIcon } from "lucide-react";
import {
  type Context,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import type { MediaStore } from "../../hooks/use-media-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { findText, type TextRange } from "../../lib/find-text.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import type { MediaCue } from "../../lib/webvtt.js";
import { Button } from "./button.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupProps,
} from "./input-group.js";
import { ScrollBox } from "./scroll-box.js";
import { Mark } from "./search-highlight.js";

/** Every word that the transcript writes itself. */
export interface TranscriptLabels {
  /**
   * The name of a time, in words and as the clock that stands there: who speaks to the computer says
   * what they see.
   */
  goTo: (time: string, clock: string) => string;
  /** The button that comes when it no longer follows. */
  backToNow: string;
  /** In place of the text when there are no cues. */
  empty: string;
  /** The search field. */
  search: string;
  previous: string;
  next: string;
  clear: string;
  /** Which of the places found is shown. */
  found: (index: number, count: number) => string;
  notFound: string;
}

const defaultLabels: TranscriptLabels = {
  goTo: (time, clock) => `Go to ${time}, ${clock}`,
  backToNow: "Back to now",
  empty: "There is no transcript for this recording.",
  search: "Search the transcript",
  previous: "Previous match",
  next: "Next match",
  clear: "Clear the search",
  found: (index, count) => `${index} of ${count}`,
  notFound: "No matches",
};

/** A place in the text of one cue. */
interface MatchPart {
  start: number;
  end: number;
  current: boolean;
}

const noParts: readonly MatchPart[] = [];

/** Languages that put no space between words, nor between two captions. */
const unspaced =
  /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;

const between = (before: string, after: string) =>
  unspaced.test(before.slice(-1)) && unspaced.test(after.slice(0, 1)) ? "" : " ";

/** A caption is broken into lines for a screen, which mean nothing in a running text. */
const flat = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((all, line) => (all ? all + between(all, line) + line : line), "");

/**
 * What changes while it plays or is searched, outside of React's state: only the lines that it is
 * about render again.
 */
interface Lines {
  cues: readonly MediaCue[];
  /** All words in one, and where in it each cue begins: a phrase may run over two captions. */
  text: string;
  starts: readonly number[];
  indexOf: (id: string) => number;
  /** `null` while nothing plays. */
  setTime: (time: number | null) => void;
  /** The cue that began last, also in a pause between two. `-1` before the first. */
  last: () => number;
  isPresent: (id: string) => boolean;
  setMatches: (matches: readonly TextRange[], current: number) => void;
  partsOf: (id: string) => readonly MatchPart[];
  subscribe: (listener: () => void) => () => void;
}

function createLines(given: readonly MediaCue[]): Lines {
  const cues = [...given].sort((a, b) => a.start - b.start);
  const places = new Map(cues.map(({ id }, index) => [id, index]));
  const starts: number[] = [];
  /** The latest end among a cue and all before it: where a search for overlapping ones may stop. */
  const ends: number[] = [];
  let text = "";
  for (const cue of cues) {
    const words = flat(cue.text);
    if (text) text += between(text, words);
    starts.push(text.length);
    text += words;
    ends.push(Math.max(cue.end, ends[ends.length - 1] ?? 0));
  }

  const listeners = new Set<() => void>();
  let last = -1;
  let present: ReadonlySet<string> = new Set();
  let parts: ReadonlyMap<string, readonly MatchPart[]> = new Map();
  const tell = () => {
    for (const listener of [...listeners]) listener();
  };

  return {
    cues,
    text,
    starts,
    indexOf: (id) => places.get(id) ?? -1,
    last: () => last,
    isPresent: (id) => present.has(id),
    partsOf: (id) => parts.get(id) ?? noParts,
    setTime(time) {
      let low = 0;
      let high = time === null ? 0 : cues.length;
      while (low < high) {
        const middle = (low + high) >> 1;
        // A player that was sent to 10 can say 9.999999.
        if ((cues[middle] as MediaCue).start <= (time as number) + 0.001) low = middle + 1;
        else high = middle;
      }
      const now = new Set<string>();
      for (let i = low - 1; i >= 0 && (ends[i] as number) > (time as number); i--) {
        const cue = cues[i] as MediaCue;
        if (cue.end > (time as number)) now.add(cue.id);
      }
      const same = now.size === present.size && [...now].every((id) => present.has(id));
      if (same && last === low - 1) return;
      last = low - 1;
      if (!same) present = now;
      tell();
    },
    setMatches(matches, current) {
      const next = new Map<string, MatchPart[]>();
      let from = 0;
      matches.forEach((match, i) => {
        while (from + 1 < cues.length && (starts[from + 1] as number) <= match.start) from++;
        for (let at = from; at < cues.length && (starts[at] as number) < match.end; at++) {
          const cue = cues[at] as MediaCue;
          const begin = starts[at] as number;
          const length = (starts[at + 1] ?? text.length) - begin;
          const part = {
            start: Math.max(0, match.start - begin),
            end: Math.min(length, match.end - begin),
            current: i === current,
          };
          if (part.end <= part.start) continue;
          const list = next.get(cue.id);
          if (list) list.push(part);
          else next.set(cue.id, [part]);
        }
      });
      if (next.size === 0 && parts.size === 0) return;
      // Of a thousand marked lines two change from one match to the next.
      const before = parts;
      const key = (list: readonly MatchPart[] | undefined) => JSON.stringify(list);
      parts = new Map(
        Array.from(next, ([id, list]) => {
          const old = before.get(id);
          return [id, old && key(old) === key(list) ? old : list];
        }),
      );
      tell();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type TranscriptGrouping = "cue" | "speaker" | "paragraph";

interface Block {
  cues: MediaCue[];
  /** Set where somebody else begins to speak. */
  speaker: string | undefined;
}

/** The end of a sentence, with what may close after it. */
const sentenceEnd = /[.!?…。！？؟।]["'”’»)\]]*$/;
/** So long a paragraph ends with the next sentence, in characters. */
const ENOUGH = 120;
/** So long it ends with the next cue: words that a machine wrote down may have no full stop. */
const PLENTY = 500;
/** A pause that begins a new paragraph, in seconds. */
const PAUSE = 2;

function toBlocks(cues: readonly MediaCue[], grouping: TranscriptGrouping): Block[] {
  const blocks: Block[] = [];
  let length = 0;
  let before: MediaCue | undefined;
  for (const cue of cues) {
    const words = flat(cue.text);
    const newSpeaker = cue.speaker !== before?.speaker;
    const ended = before !== undefined && sentenceEnd.test(flat(before.text));
    const pause = before !== undefined && cue.start - before.end >= PAUSE;
    const isLong =
      grouping === "speaker" ? length > PLENTY && ended : (length > ENOUGH && ended) || pause;
    const block = blocks[blocks.length - 1];
    if (!block || grouping === "cue" || newSpeaker || isLong || length > PLENTY * 2) {
      blocks.push({ cues: [cue], speaker: newSpeaker ? cue.speaker : undefined });
      length = words.length;
    } else {
      block.cues.push(cue);
      length += words.length;
    }
    before = cue;
  }
  return blocks;
}

interface CueState {
  /** Whether it is being said now. */
  current: boolean;
  /** What would stand there: the words, with the matches of a search marked. */
  text: ReactNode;
}

interface TranscriptValue {
  lines: Lines;
  showTimes: boolean;
  /** Whether a press leads anywhere. */
  seekable: boolean;
  hours: boolean;
  locale: Intl.LocalesArgument;
  headingLevel: 2 | 3 | 4 | 5 | 6 | undefined;
  goTo: TranscriptLabels["goTo"];
  renderCue: ((cue: MediaCue, state: CueState) => ReactNode) | undefined;
}

const TranscriptContext = createContext<TranscriptValue | null>(null);

interface SearchValue {
  labels: TranscriptLabels;
  count: number;
  /** `-1` without a match. */
  index: number;
  /** What the matches were found for. The field may be ahead of it. */
  searched: string;
  setQuery: (query: string) => void;
  move: (by: 1 | -1) => void;
}

const SearchContext = createContext<SearchValue | null>(null);

function useInside<T>(context: Context<T | null>, part: string): T {
  const value = useContext(context);
  if (!value) throw new Error(`Glowyx UI: ${part} must be inside Transcript.`);
  return value;
}

/** The words of one cue. It alone renders again when it is said, or found. */
const CueText = memo(function CueText({ cue }: { cue: MediaCue }) {
  const { lines, renderCue, seekable } = useInside(TranscriptContext, "TranscriptCue");
  const isPresent = () => lines.isPresent(cue.id);
  const current = useSyncExternalStore(lines.subscribe, isPresent, isPresent);
  const partsOf = () => lines.partsOf(cue.id);
  const parts = useSyncExternalStore(lines.subscribe, partsOf, () => noParts);

  const words = flat(cue.text);
  let text: ReactNode = words;
  if (parts.length > 0) {
    let at = 0;
    text = (
      // New as a whole with other matches: a page translator may have put elements of its own in it.
      <span key={parts.map(({ start, end }) => `${start}-${end}`).join()}>
        {parts.map(({ start, end, current }) => {
          const before = words.slice(at, start);
          // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
          at = end;
          return (
            <Fragment key={start}>
              {before}
              <Mark
                data-slot="transcript-match"
                data-current={current ? "" : undefined}
                className="data-current:outline-2 data-current:outline-ring data-current:outline-solid forced-colors:data-current:outline-[Highlight]"
              >
                {words.slice(start, end)}
              </Mark>
            </Fragment>
          );
        })}
        {words.slice(at)}
      </span>
    );
  }
  return (
    <span
      data-slot="transcript-words"
      data-cue={lines.indexOf(cue.id)}
      aria-current={current ? "true" : undefined}
      className={cn(
        "box-decoration-clone rounded-[3px]",
        seekable && "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted",
        // A line of its own is marked as a whole.
        "group-data-[cues=many]/line:aria-[current=true]:bg-[color-mix(in_oklab,var(--glowyx-transcript-fill,--theme(--color-primary))_15%,transparent)] forced-colors:aria-[current=true]:underline",
      )}
    >
      {renderCue ? renderCue(cue, { current, text }) : text}
    </span>
  );
});

type LineProps = PartProps<"div"> & {
  cues: readonly MediaCue[];
  speaker: string | undefined;
};

const lineClasses = [
  "group/line relative flex gap-3 rounded-md py-1.5 ps-4 pe-2",
  "before:absolute before:inset-y-1.5 before:start-1 before:w-[3px] before:rounded-full has-[[aria-current=true]]:before:bg-(--glowyx-transcript-fill,--theme(--color-primary)) forced-colors:has-[[aria-current=true]]:before:bg-[Highlight]",
  "data-[cues=one]:has-[[aria-current=true]]:bg-[color-mix(in_oklab,var(--glowyx-transcript-fill,--theme(--color-primary))_10%,transparent)]",
];

const Line = forwardRef<HTMLElement, LineProps>(function Line({ cues, speaker, ...props }, ref) {
  const { lines, showTimes, seekable, hours, locale, headingLevel, goTo } = useInside(
    TranscriptContext,
    "TranscriptCue",
  );
  const [first] = cues;
  const start = first?.start ?? 0;
  const clock = formatClock(start, { hours });
  const timeClasses = cn(
    "shrink-0 text-start text-muted-foreground text-xs tabular-nums leading-6",
    hours ? "w-14" : "w-10",
  );
  const Name = headingLevel ? (`h${headingLevel}` as const) : "div";
  return usePart(
    "div",
    "transcript-cue",
    cn(lineClasses),
    {
      ...props,
      children: (
        <>
          {seekable ? (
            <button
              type="button"
              data-slot="transcript-time"
              data-cue={first ? lines.indexOf(first.id) : undefined}
              aria-label={goTo(spokenTime(start, locale), clock)}
              className={cn(
                timeClasses,
                "cursor-(--glowyx-cursor-action,pointer) self-start rounded-sm hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                // Without a column of times the keyboard still needs a way to a place in the text.
                !showTimes &&
                  "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:start-4 focus-visible:z-10 focus-visible:bg-background focus-visible:px-1",
              )}
              suppressHydrationWarning
            >
              <span dir="ltr">{clock}</span>
            </button>
          ) : (
            showTimes && (
              <span data-slot="transcript-time" dir="ltr" className={timeClasses}>
                {clock}
              </span>
            )
          )}
          <div data-slot="transcript-text" className="wrap-break-word min-w-0 flex-1 leading-6">
            {speaker && (
              <Name data-slot="transcript-speaker" dir="auto" className="m-0 font-semibold text-sm">
                {speaker}
              </Name>
            )}
            <p data-slot="transcript-paragraph" dir="auto" className="m-0">
              {cues.map((cue, i) => {
                const before = cues[i - 1];
                return (
                  <Fragment key={cue.id}>
                    {before && between(flat(before.text), flat(cue.text))}
                    <CueText cue={cue} />
                  </Fragment>
                );
              })}
            </p>
          </div>
        </>
      ),
    },
    ref,
    { "data-cues": cues.length > 1 ? "many" : "one" },
  );
});

export interface TranscriptCueOwnProps {
  /** One of the transcript's cues. */
  cue: MediaCue;
  /** Whether the name of who speaks stands above it. Default `true`. */
  showSpeaker?: boolean | undefined;
}

export type TranscriptCueProps = TranscriptCueOwnProps &
  Omit<PartProps<"div">, keyof TranscriptCueOwnProps | "children">;

/** One line with its time. For an arrangement of your own, such as under the names of chapters. */
export const TranscriptCue = forwardRef<HTMLDivElement, TranscriptCueProps>(function TranscriptCue(
  { cue, showSpeaker = true, ...props },
  ref,
) {
  return (
    <Line
      ref={ref as ForwardedRef<HTMLElement>}
      cues={[cue]}
      speaker={showSpeaker ? cue.speaker : undefined}
      {...props}
    />
  );
});

/** Lines above which the browser may leave out what is far away. Find-in-page still finds it. */
const MANY = 200;

const Blocks = memo(function Blocks({
  cues,
  grouping,
}: {
  cues: readonly MediaCue[];
  grouping: TranscriptGrouping;
}) {
  const blocks = useMemo(() => toBlocks(cues, grouping), [cues, grouping]);
  const many = blocks.length > MANY;
  return blocks.map(({ cues, speaker }) => (
    <Line
      key={cues[0]?.id}
      cues={cues}
      speaker={speaker}
      className={
        many ? "[contain-intrinsic-size:auto_2.25rem] [content-visibility:auto]" : undefined
      }
    />
  ));
});

const overflows = (box: HTMLElement) => box.scrollHeight > box.clientHeight + 1;

/**
 * Moves the box, never the page, so that a cue stands in its upper middle. What is far away has no
 * layout yet, only a guess at its height: so it jumps near it first, and looks again when that is drawn.
 */
function bring(box: HTMLElement, words: Element, smooth: boolean, tries = 4): void {
  if (!overflows(box)) return;
  const room = box.getBoundingClientRect();
  const line = words.closest("[data-slot=transcript-cue]")?.getBoundingClientRect();
  const near = line && line.bottom > room.top && line.top < room.bottom;
  const place = line && !near ? line : words.getBoundingClientRect();
  const top = place.top - room.top;
  // Where it can be read with what comes next, it stays: a text that moves with every line is hard to read.
  if (near && top >= room.height * 0.1 && place.bottom - room.top <= room.height * 0.75) return;
  const way = top - room.height * 0.3;
  const far = Math.abs(way) > room.height * 2;
  box.scrollTo?.({
    top: box.scrollTop + way,
    behavior: smooth && !far ? "smooth" : "instant",
  });
  if (far && tries > 0) requestAnimationFrame(() => bring(box, words, smooth, tries - 1));
}

const cueIn = (box: HTMLElement | null, index: number) =>
  box?.querySelector(`[data-slot=transcript-words][data-cue="${index}"]`);

const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);

/** Keeps the present line in view until the reader takes over. */
function useFollow(box: RefObject<HTMLElement | null>, lines: Lines, follow: boolean) {
  const still = useReducedMotion();
  const [following, setFollowing] = useState(true);
  const active = follow && following;

  useEffect(() => {
    if (!active) return;
    const go = () => {
      const line = cueIn(box.current, lines.last());
      if (box.current && line) bring(box.current, line, !still);
    };
    let last = lines.last();
    go();
    return lines.subscribe(() => {
      if (lines.last() === last) return;
      last = lines.last();
      go();
    });
  }, [active, box, lines, still]);

  useEffect(() => {
    const element = box.current;
    if (!element || !active) return;
    const stop = () => {
      if (overflows(element)) setFollowing(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      // Space scrolls the box, but presses a time.
      if (scrollKeys.has(event.key) || (event.key === " " && event.target === element)) stop();
    };
    // The box itself is hit only beside its lines: on the scrollbar.
    const onPointerDown = (event: PointerEvent) => {
      if (event.target === element) stop();
    };
    // A press on a time brings the focus too, and then it goes on from there.
    const onFocus = (event: FocusEvent) => {
      if ((event.target as Element).matches(":focus-visible")) stop();
    };
    const page = element.ownerDocument;
    const onSelect = () => {
      const selection = page.getSelection();
      const inside = [selection?.anchorNode, selection?.focusNode].some(
        (node) => node && element.contains(node),
      );
      if (inside && !selection?.isCollapsed) stop();
    };
    element.addEventListener("wheel", stop, { passive: true });
    element.addEventListener("touchmove", stop, { passive: true });
    element.addEventListener("keydown", onKeyDown);
    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("focusin", onFocus);
    page.addEventListener("selectionchange", onSelect);
    return () => {
      element.removeEventListener("wheel", stop);
      element.removeEventListener("touchmove", stop);
      element.removeEventListener("keydown", onKeyDown);
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("focusin", onFocus);
      page.removeEventListener("selectionchange", onSelect);
    };
  }, [active, box]);

  // Before the first line there is no now to go back to.
  const hasNow = () => lines.last() >= 0;
  const started = useSyncExternalStore(lines.subscribe, hasNow, hasNow);
  return { stopped: follow && !following && started, setFollowing, still };
}

export interface TranscriptOwnProps {
  /** The lines, such as `parseVtt` makes them from a caption file. */
  cues: readonly MediaCue[];
  /** The store that you gave to a MediaPlayer. Without it, and without `onSeek`, it is a plain text. */
  store?: MediaStore | undefined;
  /** Where another player is, in seconds, in place of `store`. */
  value?: number | undefined;
  /** Called with the seconds of a line that somebody pressed, to send another player there. */
  onSeek?: ((time: number) => void) | undefined;
  /**
   * Keeps the line that is being said in view, until the reader scrolls, selects or moves the focus into
   * the text. Default `true`.
   */
  follow?: boolean | undefined;
  /**
   * Each caption on a line of its own, all that somebody says in one, or paragraphs that end with a
   * sentence, a pause or a new speaker. Default `"cue"`.
   */
  grouping?: TranscriptGrouping | undefined;
  /** A frame like a Card's, or only the text. Default `"outline"`. */
  variant?: "outline" | "plain" | undefined;
  /** Shows the times in a column of their own. Default `true`. */
  showTimes?: boolean | undefined;
  /** How high the text may grow before it scrolls, as CSS or in pixels. A height by `className` does too. */
  maxHeight?: number | string | undefined;
  /** Its name. Default `"Transcript"`. */
  label?: string | undefined;
  /** Makes the names of the speakers headings of this level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Stands above the text: TranscriptSearch, a button to copy or to download. */
  actions?: ReactNode | undefined;
  /** Draws the words of a cue. `text` in the second argument is what would stand there. */
  renderCue?: ((cue: MediaCue, state: CueState) => ReactNode) | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<TranscriptLabels> | undefined;
  /** The language of times that are read aloud. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** An arrangement of your own, of a TranscriptCue for each cue. */
  children?: ReactNode | undefined;
}

export type TranscriptProps = TranscriptOwnProps &
  Omit<PartProps<"section">, keyof TranscriptOwnProps>;

const sameCue = (a: MediaCue, b: MediaCue) => {
  const keys = Object.keys(a) as (keyof MediaCue)[];
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

/** The same list for as long as it says the same: many write it, or a `map`, in the render. */
function useSameCues(cues: readonly MediaCue[]): readonly MediaCue[] {
  const [held, setHeld] = useState(cues);
  if (held === cues) return held;
  if (held.length === cues.length && held.every((cue, i) => sameCue(cue, cues[i] as MediaCue)))
    return held;
  setHeld(cues);
  return cues;
}

/** What answers a press by itself. */
const interactive = "a,button,input,select,textarea,label,summary";

/** The words of a recording. While it plays the present line is marked, and a press on one goes there. */
export const Transcript = forwardRef<HTMLElement, TranscriptProps>(function Transcript(
  {
    cues: givenCues,
    store,
    value,
    onSeek,
    follow = true,
    grouping = "cue",
    variant = "outline",
    showTimes = true,
    maxHeight,
    label = "Transcript",
    headingLevel,
    actions,
    renderCue,
    labels: givenLabels,
    locale: givenLocale,
    children,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(givenLocale);
  const labels = { ...defaultLabels, ...givenLabels };
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLElement>(null);

  const cues = useSameCues(givenCues);
  const firstValue = useRef(value);
  const lines = useMemo(() => {
    const made = createLines(cues);
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    made.setTime(firstValue.current ?? null);
    return made;
  }, [cues]);
  useIsomorphicLayoutEffect(() => {
    firstValue.current = value;
    if (!store) {
      lines.setTime(value ?? null);
      return;
    }
    const tell = () => {
      const { time, paused } = store.getState();
      // Before it was ever played nothing is being said, though a cue may begin at 0.
      lines.setTime(time > 0 || !paused ? time : null);
    };
    tell();
    return store.subscribe(tell);
  }, [lines, store, value]);

  const { stopped, setFollowing, still } = useFollow(box, lines, follow);

  const seekable = Boolean(store || onSeek);
  const tellSeek = useRef(onSeek);
  useEffect(() => {
    tellSeek.current = onSeek;
  });
  // One listener for thousands of lines. The keyboard has the times, which are buttons.
  useEffect(() => {
    const element = box.current;
    if (!element || !seekable) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      const pressed = target.closest(interactive);
      const isTime = pressed?.matches("[data-slot=transcript-time]");
      if (event.defaultPrevented || (pressed && element.contains(pressed) && !isTime)) return;
      // The end of a selection is a press as well.
      const selection = element.ownerDocument.getSelection();
      if (!isTime && selection && !selection.isCollapsed) return;
      const cue = lines.cues[Number(target.closest<HTMLElement>("[data-cue]")?.dataset.cue ?? -1)];
      if (!cue) return;
      if (store) store.actions.seek(cue.start);
      else tellSeek.current?.(cue.start);
      setFollowing(true);
    };
    element.addEventListener("click", onClick);
    return () => element.removeEventListener("click", onClick);
  }, [lines, seekable, store, setFollowing]);

  const [query, setQueryNow] = useState("");
  const [index, setIndex] = useState(0);
  const setQuery = useCallback((next: string) => {
    setQueryNow(next);
    setIndex(0);
  }, []);
  // A letter shows at once, also when it is searched for in three hours of talk.
  const wanted = useDeferredValue(query);
  const matches = useMemo(
    () => findText(lines.text, wanted, { terms: "phrase", limit: 10_000 }),
    [lines, wanted],
  );
  const at = matches.length > 0 ? Math.min(index, matches.length - 1) : -1;
  useIsomorphicLayoutEffect(() => lines.setMatches(matches, at), [lines, matches, at]);
  const place = matches[at]?.start;
  /** Whether somebody asked for the next one, and may be shown it by the page too. */
  const asked = useRef(false);
  const show = useCallback(() => {
    if (place === undefined || !box.current) return;
    let cue = lines.starts.findIndex((start) => start > place) - 1;
    if (cue < 0) cue = lines.cues.length - 1;
    const line = cueIn(box.current, cue);
    if (!line) return;
    setFollowing(false);
    if (overflows(box.current)) bring(box.current, line, !still);
    else if (asked.current) line.scrollIntoView?.({ block: "nearest" });
    asked.current = false;
  }, [lines, place, still, setFollowing]);
  useEffect(show, [show]);

  const count = matches.length;
  const search: SearchValue = {
    labels,
    count,
    index: at,
    searched: wanted,
    setQuery,
    move(by) {
      if (count === 0) return;
      asked.current = true;
      setIndex((at + by + count) % count);
      // The next one is the same one, and the reader may have scrolled away from it.
      if (count === 1) show();
    },
  };

  const hours = (lines.cues[lines.cues.length - 1]?.start ?? 0) >= 3600;
  const context = useMemo(
    () => ({
      lines,
      showTimes,
      seekable,
      hours,
      locale,
      headingLevel,
      goTo: labels.goTo,
      renderCue,
    }),
    [lines, showTimes, seekable, hours, locale, headingLevel, labels.goTo, renderCue],
  );

  const outline = variant === "outline";
  const empty = lines.cues.length === 0;
  return (
    <TranscriptContext.Provider value={context}>
      <SearchContext.Provider value={search}>
        {usePart(
          "section",
          "transcript",
          cn(
            "relative flex min-w-0 flex-col text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            outline &&
              "overflow-hidden rounded-(--glowyx-transcript-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground",
          ),
          {
            ...props,
            children: (
              <>
                {actions && (
                  <div
                    data-slot="transcript-header"
                    className={cn(
                      "flex flex-wrap items-center gap-2",
                      outline ? "border-border border-b p-3" : "pb-3",
                    )}
                  >
                    {actions}
                  </div>
                )}
                {empty ? (
                  <p
                    data-slot="transcript-empty"
                    className={cn("m-0 text-muted-foreground", outline && "p-4")}
                  >
                    {labels.empty}
                  </p>
                ) : (
                  <ScrollBox
                    ref={box}
                    axis="y"
                    label={label}
                    data-slot="transcript-body"
                    className={cn(
                      "min-h-0 flex-1",
                      outline && "p-2",
                      // Room at the end, or the button would lie on the last line for good.
                      stopped && "pb-14",
                    )}
                    style={{ maxHeight }}
                  >
                    {children ?? <Blocks cues={lines.cues} grouping={grouping} />}
                  </ScrollBox>
                )}
                {stopped && !empty && (
                  <Button
                    size="sm"
                    variant="secondary"
                    data-slot="transcript-back"
                    className="absolute inset-x-0 bottom-3 mx-auto w-fit max-w-[90%] border border-border shadow-md"
                    onClick={() => {
                      // This button is about to go, and the focus with it. In the text it would stop again.
                      root.current?.focus({ preventScroll: true });
                      setFollowing(true);
                    }}
                  >
                    {/* No arrow: the present line may be above or below. */}
                    <LocateFixedIcon aria-hidden="true" />
                    {labels.backToNow}
                  </Button>
                )}
              </>
            ),
          },
          useMergedRefs(root, ref),
          { "aria-label": label, tabIndex: -1, "data-variant": variant },
        )}
      </SearchContext.Provider>
    </TranscriptContext.Provider>
  );
});

export interface TranscriptSearchOwnProps {
  /** What is searched for, when you hold it. */
  value?: string | undefined;
  /** What it begins with. Default empty. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  /** Default the word `search` of the transcript's `labels`. */
  placeholder?: string | undefined;
}

export type TranscriptSearchProps = TranscriptSearchOwnProps &
  Omit<InputGroupProps, keyof TranscriptSearchOwnProps | "children">;

/** Finds words in the transcript, in any case and with accents or without. Put it into `actions`. */
export const TranscriptSearch = forwardRef<HTMLElement, TranscriptSearchProps>(
  function TranscriptSearch(
    { value: givenValue, defaultValue = "", onValueChange, placeholder, className, ...props },
    ref,
  ) {
    const { labels, count, index, searched, setQuery, move } = useInside(
      SearchContext,
      "TranscriptSearch",
    );
    const [value, setValue] = useControllableState({
      value: givenValue,
      defaultValue,
      onValueChange,
    });
    const input = useRef<HTMLInputElement>(null);
    const { announce, region } = useAnnounce();

    const query = value.trim();
    useEffect(() => setQuery(query), [query, setQuery]);
    useEffect(() => () => setQuery(""), [setQuery]);

    const says = count > 0 ? labels.found(index + 1, count) : labels.notFound;
    const shown = query && query === searched ? says : "";
    useEffect(() => announce(shown), [announce, shown]);

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter") {
        // It may stand in a form of the page.
        event.preventDefault();
        move(event.shiftKey ? -1 : 1);
      } else if (event.key === "Escape" && value) {
        // Only the search goes, and not a dialog around it.
        event.preventDefault();
        event.stopPropagation();
        setValue("");
      }
    }

    return (
      <InputGroup
        ref={ref}
        size="sm"
        data-slot="transcript-search"
        className={cn("min-w-0 flex-[1_1_14rem]", className as string)}
        {...props}
      >
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          // Not type="search": Safari and Chrome would add a cross of their own.
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          aria-label={labels.search}
          placeholder={placeholder ?? labels.search}
          value={value}
          onValueChange={(next) => setValue(next)}
          onKeyDown={onKeyDown}
        />
        {value && (
          <InputGroupAddon align="end">
            <span data-slot="transcript-count" className="text-xs tabular-nums">
              {shown}
            </span>
            <InputGroupButton
              iconOnly
              aria-label={labels.previous}
              disabled={count === 0}
              focusableWhenDisabled
              onClick={() => move(-1)}
            >
              <ChevronUpIcon aria-hidden="true" />
            </InputGroupButton>
            <InputGroupButton
              iconOnly
              aria-label={labels.next}
              disabled={count === 0}
              focusableWhenDisabled
              onClick={() => move(1)}
            >
              <ChevronDownIcon aria-hidden="true" />
            </InputGroupButton>
            <InputGroupButton
              iconOnly
              aria-label={labels.clear}
              onClick={() => {
                // This button goes with the words.
                input.current?.focus();
                setValue("");
              }}
            >
              <XIcon aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        )}
        {region}
      </InputGroup>
    );
  },
);
