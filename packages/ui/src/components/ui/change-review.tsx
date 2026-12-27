"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Columns2Icon,
  EyeIcon,
  TextIcon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  forwardRef,
  memo,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAttach } from "../../hooks/use-attach.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { coverEdge } from "../../lib/cover-edge.js";
import { applyProse, diffProse, fitProse, type ProseChange } from "../../lib/diff-prose.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Spinner } from "./spinner.js";
import {
  Toolbar,
  ToolbarButton,
  type ToolbarProps,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "./toolbar.js";

export type ChangeReviewView = "inline" | "side" | "result";
export type ChangeReviewDecision = "accepted" | "rejected";
/** What was decided, by the `id` of the change. */
export type ChangeReviewDecisions = Readonly<Record<string, ChangeReviewDecision>>;

export interface ChangeReviewChange extends ProseChange {
  /** Why it was changed. It stands beside the tick and the cross. */
  note?: ReactNode | undefined;
}

/** The words of a ChangeReview. */
export interface ChangeReviewLabels {
  /** Names a change. Default `"Change 2 of 5"`, and `"Change 2 of 5, accepted"` once it is decided. */
  change: (at: number, count: number, decision: ChangeReviewDecision | undefined) => string;
  /** The name of the tick. Default `"Accept change 2"`. */
  accept: (at: number) => string;
  /** The name of the cross. Default `"Reject change 2"`. */
  reject: (at: number) => string;
  /** Read before the words that go. Default `"removed:"`. */
  removed: string;
  /** Read before the words that come. Default `"added:"`. */
  added: string;
  /** Read where no more than a space has changed. Default `"space"`. */
  space: string;
  /** Read where no more than a line break has changed. Default `"line break"`. */
  lineBreak: string;
  /** Above the first column. Default `"Before"`. */
  before: string;
  /** Above the second column. Default `"After"`. */
  after: string;
  /** The name of the bar. Default `"Changes"`. */
  bar: string;
  /** Where people are: `"2 of 5"`. `at` is 0 while they look at none: `"5 changes"`. */
  position: (at: number, count: number) => string;
  /** How many aren't decided. Default `"3 open"`, and `"All decided"` for 0. */
  open: (count: number) => string;
  /** Default `"Previous change"`. */
  previous: string;
  /** Default `"Next change"`. */
  next: string;
  /** Default `"Reject all"`. */
  rejectAll: string;
  /** Default `"Accept all"`. */
  acceptAll: string;
  /** The button that hands on the text. Default `"Done"`. */
  finish: string;
  /** Default `"No changes"`. */
  none: string;
  /** While the text still arrives. Default `"Still being written"`. */
  writing: string;
  /** The name of the choice between the views. Default `"View"`. */
  view: string;
  /** Default `"In the text"`, `"Side by side"` and `"Result"`. */
  views: Readonly<Record<ChangeReviewView, string>>;
}

const words: ChangeReviewLabels = {
  change: (at, count, decision) => `Change ${at} of ${count}${decision ? `, ${decision}` : ""}`,
  accept: (at) => `Accept change ${at}`,
  reject: (at) => `Reject change ${at}`,
  removed: "removed:",
  added: "added:",
  space: "space",
  lineBreak: "line break",
  before: "Before",
  after: "After",
  bar: "Changes",
  position: (at, count) =>
    at > 0 ? `${at} of ${count}` : count === 1 ? "1 change" : `${count} changes`,
  open: (count) => (count > 0 ? `${count} open` : "All decided"),
  previous: "Previous change",
  next: "Next change",
  rejectAll: "Reject all",
  acceptAll: "Accept all",
  finish: "Done",
  none: "No changes",
  writing: "Still being written",
  view: "View",
  views: { inline: "In the text", side: "Side by side", result: "Result" },
};

export interface ChangeReviewOwnProps {
  /** The text as it is. */
  before: string;
  /** The text as it would be with every change in it. Not needed with `changes`. */
  after?: string | undefined;
  /**
   * The changes, if you have them: each with its place in `before`. One that doesn't fit the text, or
   * lies over another, is left out. Default: what `diffProse` finds between the two texts.
   */
  changes?: readonly ChangeReviewChange[] | undefined;
  /** Whether more of `after` is to come. Until then it stands there without marks. Default `false`. */
  streaming?: boolean | undefined;
  /** What was decided, by the `id` of the change. What isn't in it is open. */
  decisions?: ChangeReviewDecisions | undefined;
  /** What is decided at first. */
  defaultDecisions?: ChangeReviewDecisions | undefined;
  /** Called with all decisions. `id` is the change that was decided, or `null` for all at once. */
  onDecisionsChange?:
    | ((decisions: ChangeReviewDecisions, details: { id: string | null }) => void)
    | undefined;
  /**
   * Adds a button that hands on the text: `before` with what was accepted in it. What is still open
   * counts as rejected. The button works for as long as a returned promise does.
   */
  onFinish?:
    | ((text: string, details: { decisions: ChangeReviewDecisions; open: number }) => unknown)
    | undefined;
  /**
   * `inline` has both versions in one text, `side` has them beside each other where there is room, and
   * `result` is the text as it would be now, without marks. Default `"inline"`.
   */
  view?: ChangeReviewView | undefined;
  /** The view at first. Default `"inline"`. */
  defaultView?: ChangeReviewView | undefined;
  /** Called when somebody chooses another view in the bar. */
  onViewChange?: ((view: ChangeReviewView) => void) | undefined;
  /** The smallest thing that changes. Default `"word"`. */
  granularity?: "word" | "sentence" | "paragraph" | undefined;
  /** The language of the text, for where a word ends. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Letters of 14 or 16px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<ChangeReviewLabels> | undefined;
}
export type ChangeReviewProps = ChangeReviewOwnProps &
  Omit<PartProps<"div">, keyof ChangeReviewOwnProps>;

interface Review {
  before: string;
  after: string;
  changes: readonly ChangeReviewChange[];
  decisions: ChangeReviewDecisions;
  /** How many aren't decided. */
  open: number;
  isWriting: boolean;
  view: ChangeReviewView;
  setView: (view: ChangeReviewView) => void;
  size: "sm" | "md";
  labels: ChangeReviewLabels;
  /** The place of the change that people look at, or -1. */
  current: number;
  setCurrent: (at: number) => void;
  decide: (at: number, decision: ChangeReviewDecision) => void;
  decideAll: (decision: ChangeReviewDecision) => void;
  go: (step: 1 | -1) => void;
  finish: (() => void) | undefined;
  isFinishing: boolean;
}
const ReviewContext = createContext<Review | null>(null);

function useReview(part: string): Review {
  const review = useContext(ReviewContext);
  if (!review) throw new Error(`Glowyx UI: ${part} must be used inside a ChangeReview.`);
  return review;
}

const nothing: ChangeReviewDecisions = {};

/**
 * What somebody wants to change in a text, to accept or reject piece by piece. For prose: code is better
 * read in a DiffViewer.
 */
export const ChangeReview = forwardRef<HTMLElement, ChangeReviewProps>(function ChangeReview(
  {
    before,
    after = before,
    changes: given,
    streaming = false,
    decisions: ownDecisions,
    defaultDecisions = nothing,
    onDecisionsChange,
    onFinish,
    view: ownView,
    defaultView = "inline",
    onViewChange,
    granularity = "word",
    locale: ownLocale,
    size = "md",
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const labels = useMemo(() => ({ ...words, ...ownLabels }), [ownLabels]);
  const locale = useFormatLocale(ownLocale);
  const { announce, region } = useAnnounce();
  const [view, setView] = useControllableState({
    value: ownView,
    defaultValue: defaultView,
    onValueChange: onViewChange,
    name: "view",
  });

  const isWriting = streaming && !given;
  const changes = useMemo(() => {
    if (given) return fitProse(before, given);
    // Half a text would look as if the rest had been taken away.
    return isWriting ? [] : diffProse(before, after, { granularity, locale });
  }, [given, isWriting, before, after, granularity, locale]);

  const [kept, setKept] = useState(defaultDecisions);
  const decisions = ownDecisions ?? kept;
  const [currentId, setCurrentId] = useState<string | null>(null);
  // What is found here is only numbered, so the same number means something else in another text.
  const [compared, setCompared] = useState([before, after, granularity]);
  if (!given && !isWriting && [before, after, granularity].some((it, at) => it !== compared[at])) {
    setCompared([before, after, granularity]);
    setKept(nothing);
    setCurrentId(null);
  }
  const current = changes.findIndex(({ id }) => id === currentId);
  const open = changes.filter(({ id }) => !decisions[id]).length;

  const [isFinishing, setIsFinishing] = useState(false);

  const setDecisions = (next: ChangeReviewDecisions, id: string | null) => {
    if (!ownDecisions) setKept(next);
    onDecisionsChange?.(next, { id });
    announce(labels.open(changes.filter((change) => !next[change.id]).length));
  };

  /** Puts the focus on a button of a change, and brings the change into view. */
  const goTo = (at: number, decision: ChangeReviewDecision) => {
    const change = root.current?.querySelector(
      `[data-slot=change-review-change][data-index="${at}"]`,
    );
    change
      ?.querySelector<HTMLElement>(`[data-decides=${decision}]`)
      ?.focus({ preventScroll: true });
    change?.scrollIntoView?.({ block: "nearest" });
  };

  const go = useStableCallback((step: 1 | -1) => {
    const count = changes.length;
    const focused = root.current?.ownerDocument.activeElement;
    // Round the end. From nowhere the way back begins there.
    goTo(
      (Math.max(current, step < 0 ? 0 : -1) + step + count) % count,
      focused?.getAttribute("data-decides") === "rejected" ? "rejected" : "accepted",
    );
  });

  const decide = useStableCallback((at: number, decision: ChangeReviewDecision) => {
    const id = changes[at]?.id;
    if (id === undefined || isFinishing) return;
    const { [id]: last, ...others } = decisions;
    // A second press takes it back.
    if (last === decision) {
      setDecisions(others, id);
      return;
    }
    setDecisions({ ...others, [id]: decision }, id);
    const isOpen = (other: ChangeReviewChange) => other.id !== id && !decisions[other.id];
    const next = changes.findIndex((other, place) => place > at && isOpen(other));
    const first = next < 0 ? changes.findIndex(isOpen) : next;
    // The same button: who rejects a few in a row by keyboard must not accept the next one.
    if (first >= 0) goTo(first, decision);
  });

  const decideAll = useStableCallback((decision: ChangeReviewDecision) => {
    // Once nothing is open it is for all of them, or the button would do nothing.
    const wanted = open > 0 ? changes.filter(({ id }) => !decisions[id]) : changes;
    const decided = Object.fromEntries(wanted.map(({ id }) => [id, decision]));
    setDecisions({ ...decisions, ...decided }, null);
  });

  const finish = useStableCallback(() => {
    const accepted = changes.filter(({ id }) => decisions[id] === "accepted");
    const answer = onFinish?.(applyProse(before, accepted), { decisions, open });
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setIsFinishing(true);
    void Promise.resolve(answer).finally(() => setIsFinishing(false));
  });

  const wasWriting = useRef(isWriting);
  useEffect(() => {
    if (wasWriting.current && !isWriting) {
      announce(changes.length > 0 ? labels.position(0, changes.length) : labels.none);
    }
    wasWriting.current = isWriting;
  }, [isWriting, changes.length, labels, announce]);

  // Elsewhere F7 is the browser's own.
  const keys = { target: root, enabled: view !== "result" && changes.length > 0 };
  useHotkey("f7", () => go(1), keys);
  useHotkey("shift+f7", () => go(-1), keys);

  const setCurrent = useStableCallback((at: number) => setCurrentId(changes[at]?.id ?? null));
  // A new one each time: nearly all of it changes with each decision, and a Change has only its own part.
  const review: Review = {
    before,
    after,
    changes,
    decisions,
    open,
    isWriting,
    view,
    setView,
    size,
    labels,
    current,
    setCurrent,
    decide,
    decideAll,
    go,
    finish: onFinish && finish,
    isFinishing,
  };

  const drawn = usePart(
    "div",
    "change-review",
    "relative w-full min-w-0",
    {
      ...props,
      children: (
        <>
          {children ?? (
            <>
              <ChangeReviewText />
              <ChangeReviewBar />
            </>
          )}
          {region}
        </>
      ),
    },
    ref,
    { "data-view": view },
  );
  return <ReviewContext.Provider value={review}>{drawn}</ReviewContext.Provider>;
});

/** Text that stays, or the place of a change. */
type Part = string | number;

/** The text and its changes in their order: one row, or one for each paragraph that both versions have. */
function rowsOf(before: string, changes: readonly ProseChange[], isParted: boolean): Part[][] {
  const rows: Part[][] = [[]];
  const add = (text: string) => {
    for (const part of isParted ? (text.match(/[^\n]*\n+|[^\n]+/g) ?? []) : [text]) {
      if (part) rows.at(-1)?.push(part);
      if (isParted && part.endsWith("\n")) rows.push([]);
    }
  };
  let at = 0;
  changes.forEach(({ start, before: part }, index) => {
    add(before.slice(at, start));
    rows.at(-1)?.push(index);
    at = start + part.length;
  });
  add(before.slice(at));
  return rows.filter((row) => row.length > 0);
}

const marks = {
  added:
    "rounded-[2px] bg-success/15 text-foreground underline decoration-2 decoration-success underline-offset-3 [box-decoration-break:clone]",
  removed:
    "me-0.5 rounded-[2px] bg-destructive/10 text-muted-foreground line-through decoration-destructive [box-decoration-break:clone]",
};

/** Words that go or come. Most screen readers leave the tags out, so a word before them says which. */
function Words({
  kind,
  labels,
  children: text,
}: {
  kind: "added" | "removed";
  labels: ChangeReviewLabels;
  children: string;
}) {
  const Tag = kind === "added" ? "ins" : "del";
  const isBlank = !text.trim();
  const breaks = text.split("\n").length - 1;
  return (
    <Tag data-slot={`change-review-${kind}`} className={marks[kind]}>
      {/* A bdi, or it would count for the direction of the text. */}
      <bdi data-slot="change-review-said" className="sr-only select-none">
        {` ${labels[kind]} ${isBlank ? (breaks > 0 ? labels.lineBreak : labels.space) : ""}`}
      </bdi>
      {isBlank && (
        <span aria-hidden="true" data-slot="change-review-blank" className="select-none">
          {"¶".repeat(breaks) || "␣"}
        </span>
      )}
      {text}
    </Tag>
  );
}

const pairButton = [
  "inline-flex size-7 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-[calc(var(--radius)*0.5)] transition-colors duration-150 motion-reduce:transition-none pointer-coarse:size-9 [&>svg]:size-4",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
  "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:opacity-50",
  "forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] forced-colors:aria-pressed:forced-color-adjust-none",
].join(" ");
const pairLooks = {
  accepted:
    "text-[color-mix(in_oklab,--theme(--color-success)_70%,--theme(--color-foreground))] hover:bg-success/15 aria-pressed:bg-success aria-pressed:text-success-foreground",
  rejected:
    "text-[color-mix(in_oklab,--theme(--color-destructive)_80%,--theme(--color-foreground))] hover:bg-destructive/12 aria-pressed:bg-destructive aria-pressed:text-destructive-foreground",
};

interface ChangeProps extends Pick<Review, "labels" | "setCurrent" | "decide" | "isFinishing"> {
  change: ChangeReviewChange;
  at: number;
  count: number;
  decision: ChangeReviewDecision | undefined;
  isCurrent: boolean;
  /** Whether Tab leads to it. F7 and the bar go to the others. */
  isStop: boolean;
  /** Whether what goes stands in a column of its own. */
  isSide: boolean;
}

/** One change: its words, and the two buttons that decide it. By itself, as a text may have hundreds. */
const Change = memo(function Change({
  change: { before, after, note },
  at,
  count,
  decision,
  isCurrent,
  isStop,
  isSide,
  labels,
  setCurrent,
  decide,
  isFinishing,
}: ChangeProps) {
  const id = useId();
  const noteId = useId();
  // Where it can't be seen it is for screen readers, and must hold nothing that takes the focus.
  const hasNote = note != null && (isCurrent || typeof note === "string");
  const stays = decision === "accepted" ? after : before;
  const isGone = decision ? !stays.trim() : isSide && !after;
  const button = (kind: ChangeReviewDecision, label: string, icon: ReactNode) => (
    <button
      type="button"
      data-slot={`change-review-${kind === "accepted" ? "accept" : "reject"}`}
      data-decides={kind}
      aria-label={label}
      aria-pressed={decision === kind}
      aria-describedby={hasNote ? `${id} ${noteId}` : id}
      aria-disabled={isFinishing || undefined}
      tabIndex={isStop ? 0 : -1}
      onFocus={() => setCurrent(at)}
      onClick={() => decide(at, kind)}
      className={cn(pairButton, pairLooks[kind])}
    >
      {icon}
    </button>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't stand in a line of text.
    // biome-ignore lint/a11y/useKeyWithClickEvents: by keyboard, F7 and Tab lead to its buttons.
    <span
      role="group"
      aria-label={labels.change(at + 1, count, decision)}
      data-slot="change-review-change"
      data-index={at}
      data-decision={decision ?? "open"}
      data-current={isCurrent ? "" : undefined}
      onClick={({ currentTarget, target }) => {
        // Not after somebody has marked some of its words.
        const isMarked = currentTarget.ownerDocument.getSelection()?.isCollapsed === false;
        if (isMarked || (target as Element).closest("button")) return;
        currentTarget.querySelector<HTMLElement>("[data-decides]")?.focus({ preventScroll: true });
      }}
      className={cn(
        "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] scroll-mb-36 cursor-(--glowyx-cursor-action,pointer) rounded-[2px] [box-decoration-break:clone]",
        isCurrent && "outline-2 outline-ring outline-offset-2",
      )}
    >
      <span id={id} data-slot="change-review-words">
        {decision ? (
          <span
            data-slot="change-review-settled"
            className={cn(
              "underline decoration-dotted underline-offset-4",
              decision === "accepted" ? "decoration-success" : "decoration-muted-foreground",
            )}
          >
            {stays}
          </span>
        ) : (
          <>
            {before && (
              <span data-slot="change-review-gone" className={isSide ? "@xl:sr-only" : undefined}>
                <Words kind="removed" labels={labels}>
                  {before}
                </Words>
                {/* There may be no space between the two. */}
                {after && <wbr />}
              </span>
            )}
            {after && (
              <Words kind="added" labels={labels}>
                {after}
              </Words>
            )}
          </>
        )}
        {isGone && (
          // Nothing of it is left to see here, and still people have to find and press it.
          <span
            aria-hidden="true"
            data-slot="change-review-place"
            className={cn(
              "relative mx-1 inline-block h-[0.9em] w-1 rounded-full align-[-0.1em] after:absolute after:-inset-x-2.5 after:-inset-y-1 forced-colors:bg-[CanvasText]",
              decision === "accepted" ? "bg-success" : "bg-muted-foreground",
              !decision && "hidden bg-destructive @xl:inline-block",
            )}
          />
        )}
      </span>
      {/* All of it stays in the line: a flex box here would put a line break into copied text. */}
      <span
        data-slot="change-review-actions"
        className={
          isCurrent
            ? `absolute z-30 block w-max max-w-[min(100%,20rem)] select-none whitespace-nowrap rounded-[calc(var(--radius)*0.75)] border border-border bg-popover p-[3px] text-popover-foreground text-sm/5 print:hidden ${popupClasses.shadow}`
            : "sr-only select-none"
        }
      >
        {button("accepted", labels.accept(at + 1), <CheckIcon aria-hidden="true" />)}
        {button("rejected", labels.reject(at + 1), <XIcon aria-hidden="true" />)}
        {hasNote && (
          <span
            id={noteId}
            data-slot="change-review-note"
            className="inline-block max-w-[calc(100%-3.5rem)] whitespace-normal py-1 ps-1.5 pe-2 align-top pointer-coarse:max-w-[calc(100%-4.5rem)]"
          >
            {note}
          </span>
        )}
      </span>
    </span>
  );
});

const texts = { sm: "text-sm/6", md: "text-base/7" };
/** Between a change and its buttons, in pixels. */
const GAP = 4;

export type ChangeReviewTextProps = Omit<PartProps<"div">, "children">;

/** The text with its changes. */
export const ChangeReviewText = forwardRef<HTMLElement, ChangeReviewTextProps>(
  function ChangeReviewText({ onClick, ...props }, forwardedRef) {
    const review = useReview("ChangeReviewText");
    const { before, after, changes, decisions, view, size, labels, current, isWriting } = review;
    const { setCurrent, decide, isFinishing } = review;
    const box = useRef<HTMLElement>(null);
    const ref = useMergedRefs(box, forwardedRef);
    const isSide = view === "side" && !isWriting;
    const rows = useMemo(() => rowsOf(before, changes, isSide), [before, changes, isSide]);

    /** Puts the two buttons below the last line of their change, within the text. */
    const place = useStableCallback(() => {
      const area = box.current;
      const change = area?.querySelector("[data-slot=change-review-change][data-current]");
      const pair = change?.querySelector<HTMLElement>("[data-slot=change-review-actions]");
      const lines = [...(change?.getClientRects() ?? [])].filter(({ width }) => width > 0);
      const [first, last] = [lines[0], lines.at(-1)];
      if (!area || !pair || !first || !last) return;
      const edges = area.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = pair;
      const above = first.top - height - GAP;
      // A long reason may have no room below the last lines of the text.
      const isAbove = last.bottom + GAP + height > edges.bottom && above >= edges.top;
      const line = isAbove ? first : last;
      const isRightToLeft = getComputedStyle(pair).direction === "rtl";
      const wanted = isRightToLeft ? line.right - width : line.left;
      const x = Math.max(edges.left, Math.min(wanted, edges.right - width));
      // By its left side, whichever way people read: that is what the browser has measured.
      pair.style.left = `${Math.round(x - edges.left)}px`;
      pair.style.top = `${Math.round((isAbove ? above : last.bottom + GAP) - edges.top)}px`;
    });
    // After each drawing, since a decision changes how long the words are.
    useIsomorphicLayoutEffect(place);
    useEffect(() => {
      const sizes = new ResizeObserver(place);
      if (box.current) sizes.observe(box.current);
      return () => sizes.disconnect();
    }, [place]);

    const stop = Math.max(
      0,
      current >= 0 ? current : changes.findIndex(({ id }) => !decisions[id]),
    );
    const draw = (part: Part) => {
      const change = typeof part === "number" ? changes[part] : undefined;
      if (!change) return part;
      const at = part as number;
      return (
        <Change
          key={change.id}
          count={changes.length}
          decision={decisions[change.id]}
          isCurrent={at === current}
          isStop={at === stop}
          {...{ change, at, isSide, labels, setCurrent, decide, isFinishing }}
        />
      );
    };
    const drawBefore = (part: Part) => {
      const change = typeof part === "number" ? changes[part] : undefined;
      if (!change) return part;
      if (!change.before || decisions[change.id] === "rejected") return change.before;
      return (
        <Words key={change.id} kind="removed" labels={labels}>
          {change.before}
        </Words>
      );
    };

    let text: ReactNode;
    if (isWriting) {
      text = after;
    } else if (view === "result") {
      text = applyProse(
        before,
        changes.filter(({ id }) => decisions[id] === "accepted"),
      );
    } else if (isSide) {
      text = (
        <div data-slot="change-review-columns" className="grid gap-y-1">
          <div
            aria-hidden="true"
            data-slot="change-review-heads"
            className="mb-1 hidden grid-cols-2 gap-x-8 border-border border-b pb-1.5 font-medium text-muted-foreground text-xs @xl:grid"
          >
            <span data-slot="change-review-head">{labels.before}</span>
            <span data-slot="change-review-head">{labels.after}</span>
          </div>
          {rows.map((row, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is known by its place alone.
            <div key={at} data-slot="change-review-row" className="grid gap-x-8 @xl:grid-cols-2">
              {/* Screen readers find both versions in the other column. */}
              <div
                aria-hidden="true"
                dir="auto"
                data-slot="change-review-before"
                className="hidden min-w-0 @xl:block"
              >
                {row.map(drawBefore)}
              </div>
              <div dir="auto" data-slot="change-review-after" className="min-w-0">
                {row.map(draw)}
              </div>
            </div>
          ))}
        </div>
      );
    } else {
      text = rows[0]?.map(draw);
    }
    return usePart(
      "div",
      "change-review-text",
      cn(
        "relative min-w-0 whitespace-pre-wrap wrap-break-word text-foreground",
        texts[size],
        // The buttons of a change in the last line stand here.
        changes.length > 0 && "pb-11 pointer-coarse:pb-13 print:pb-0",
        isSide && "@container",
      ),
      {
        ...props,
        onClick: (event) => {
          onClick?.(event);
          const isIn = (event.target as Element).closest("[data-slot=change-review-change]");
          if (!isIn) setCurrent(-1);
        },
        children: text,
      },
      ref,
      isSide ? undefined : { dir: "auto" },
    );
  },
);

const viewIcons = { inline: <TextIcon />, side: <Columns2Icon />, result: <EyeIcon /> };

export interface ChangeReviewBarOwnProps {
  /** The views that people can choose from, such as `["inline", "side", "result"]`. Default: no choice. */
  views?: readonly ChangeReviewView[] | undefined;
  /** More tools, such as a ToolbarButton that asks for another version. They stand before the last ones. */
  children?: ReactNode | undefined;
}
export type ChangeReviewBarProps = ChangeReviewBarOwnProps &
  Omit<ToolbarProps, keyof ChangeReviewBarOwnProps | "label">;

/** A bar at the lower edge: where people are, the way to the next change, and all of them at once. */
export const ChangeReviewBar = forwardRef<HTMLDivElement, ChangeReviewBarProps>(
  function ChangeReviewBar({ views = [], children, className, ...props }, forwardedRef) {
    const bar = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(bar, forwardedRef);
    useAttach(bar, coverEdge);
    const review = useReview("ChangeReviewBar");
    const { changes, current, open, view, setView, labels, isWriting } = review;
    const { go, decideAll, finish, isFinishing } = review;
    const count = changes.length;
    return (
      <Toolbar
        ref={ref}
        data-slot="change-review-bar"
        label={labels.bar}
        variant="floating"
        size="sm"
        disabled={isFinishing}
        className={mergeClassName(
          "sticky bottom-[calc(var(--glowyx-inset-bottom,0px)+env(safe-area-inset-bottom,0px)+1rem)] z-20 mx-auto gap-y-1 ps-3 text-sm print:hidden",
          className,
        )}
        {...props}
      >
        <span
          data-slot="change-review-position"
          className="inline-flex min-h-7 items-center gap-2 pe-1 tabular-nums"
        >
          {isWriting && <Spinner decorative size="xs" />}
          {/* Else "2 of 5" would turn round on a page from right to left. */}
          <bdi>
            {isWriting
              ? labels.writing
              : count > 0
                ? labels.position(current + 1, count)
                : labels.none}
          </bdi>
        </span>
        {count > 0 && (
          <>
            <ToolbarButton
              tooltip={labels.previous}
              shortcut="shift+f7"
              disabled={view === "result"}
              onClick={() => go(-1)}
            >
              <ChevronUpIcon />
            </ToolbarButton>
            <ToolbarButton
              tooltip={labels.next}
              shortcut="f7"
              disabled={view === "result"}
              onClick={() => go(1)}
            >
              <ChevronDownIcon />
            </ToolbarButton>
            <ToolbarSeparator />
            <bdi
              data-slot="change-review-open"
              className="px-1.5 text-muted-foreground tabular-nums"
            >
              {labels.open(open)}
            </bdi>
            <ToolbarButton onClick={() => decideAll("rejected")}>{labels.rejectAll}</ToolbarButton>
            <ToolbarButton onClick={() => decideAll("accepted")}>{labels.acceptAll}</ToolbarButton>
          </>
        )}
        {views.length > 0 && !isWriting && (
          <ToolbarToggleGroup
            label={labels.view}
            value={[view]}
            onValueChange={([next]) => next && setView(next)}
          >
            {views.map((each) => (
              <ToolbarToggle key={each} value={each} tooltip={labels.views[each]}>
                {viewIcons[each]}
              </ToolbarToggle>
            ))}
          </ToolbarToggleGroup>
        )}
        {children}
        {finish && !isWriting && (
          <ToolbarButton
            aria-busy={isFinishing || undefined}
            onClick={finish}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isFinishing && <Spinner decorative />}
            {labels.finish}
          </ToolbarButton>
        )}
      </Toolbar>
    );
  },
);
