"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, ChevronDownIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type UIEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type DiffLine, type DiffPatchFile, parsePatch } from "../../lib/diff-lines.js";
import {
  blocksOfHunks,
  colorLines,
  compareTexts,
  type DiffBlock,
  type DiffPiece,
  foldLines,
  type GapBlock,
  type LineColors,
  type OpenedLines,
  piecesOfLine,
  proseOf,
  type SplitRow,
  splitRows,
} from "../../lib/diff-viewer-rows.js";
import {
  type CodeLanguage,
  type CodeToken,
  codeTokenClasses,
  highlightCode,
} from "../../lib/highlight-code.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { IconButton } from "./icon-button.js";
import { ScrollBox } from "./scroll-box.js";

// Physical sides: left-0 left-(--glowyx-diff-viewer-old) border-l text-left. Code runs to the right on every page.

/** The two texts: the one from before, and the one there is now. */
export type DiffSide = "before" | "after";

/** All words that a Diff Viewer writes. */
export interface DiffViewerLabels {
  /** Names the table, and the button that folds it. `file` is missing without a title. */
  changes: (file: string | undefined) => string;
  oldLine: string;
  newLine: string;
  /** The heading of the lines in one column, and of each side of two. */
  code: string;
  oldCode: string;
  newCode: string;
  /** Said before each line that changed, and before words in prose. */
  added: string;
  removed: string;
  /** Shown in place of lines when there is nothing to show. */
  equal: string;
  onlySpaces: string;
  reasons: Readonly<Record<NonNullable<DiffPatchFile["reason"]>, string>>;
  /** Shown above the lines. The kinds are `"LF"`, `"CRLF"` and `"mixed"`. */
  lineEnds: (before: string, after: string) => string;
  /** Shown behind a last line. */
  noNewline: string;
  /** Shown while a file with very many changes is closed, and its button. */
  tooMany: (changed: number) => string;
  showChanges: string;
  /** Between the hunks of a patch, which doesn't hold these lines. */
  hidden: (lines: number) => string;
  showHidden: (lines: number) => string;
  /** The two buttons that open some lines below or above the ones that show. */
  showAfter: (lines: number, line: number) => string;
  showBefore: (lines: number, line: number) => string;
  /** What happened to the file as a whole. */
  file: Readonly<Record<Exclude<DiffPatchFile["change"], "modified">, string>>;
  viewed: string;
  stats: (added: number, removed: number) => string;
  /** Above a patch with several files. */
  files: (files: number) => string;
  /** Names the first line of each change, which n and p lead to. */
  change: (change: number, of: number) => string;
  /** Names the button on a line's number, and a comment on a line that a patch doesn't hold. */
  line: (side: DiffSide, line: number) => string;
}

const number = (value: number) => new Intl.NumberFormat("en-US").format(value);
const plural = (value: number, one: string, more = `${one}s`) =>
  `${number(value)} ${value === 1 ? one : more}`;

const defaultLabels: DiffViewerLabels = {
  changes: (file) => (file ? `Changes in ${file}` : "Changes"),
  oldLine: "Old line",
  newLine: "New line",
  code: "Code",
  oldCode: "Old code",
  newCode: "New code",
  added: "Added",
  removed: "Removed",
  equal: "No changes",
  onlySpaces: "Only spaces changed",
  reasons: {
    renamed: "Renamed without changes",
    copied: "Copied without changes",
    binary: "A binary file, so there are no lines to show",
    mode: "Only the permissions of the file changed",
    empty: "The file is empty",
    merge: "Changes against several versions can't be shown here",
  },
  lineEnds: (before, after) => `The line ends changed from ${before} to ${after}`,
  noNewline: "No newline at the end",
  tooMany: (changed) => plural(changed, "changed line"),
  showChanges: "Show the changes",
  hidden: (lines) => `${plural(lines, "line")} not shown`,
  showHidden: (lines) => `Show ${plural(lines, "hidden line")}`,
  showAfter: (lines, line) => `Show ${plural(lines, "line")} after line ${number(line)}`,
  showBefore: (lines, line) => `Show ${plural(lines, "line")} before line ${number(line)}`,
  file: { added: "New", deleted: "Deleted", renamed: "Renamed", copied: "Copied" },
  viewed: "Viewed",
  stats: (added, removed) => `${plural(added, "line")} added, ${number(removed)} removed`,
  files: (files) => `${plural(files, "file")} changed`,
  change: (change, of) => `Change ${number(change)} of ${number(of)}`,
  line: (side, line) => `${side === "before" ? "Old" : "New"} line ${number(line)}`,
};

/** Something that stands below a line, such as a comment on it. */
export interface DiffNote {
  /** Which text the line is in. Default `"after"`. */
  side?: DiffSide | undefined;
  /** The number of the line, from 1. It is shown even when the lines around it are hidden. */
  line: number;
  /** The file's name, in a patch with several. */
  file?: string | undefined;
  content: ReactNode;
}

/** The line whose number was pressed. */
export interface DiffLinePlace {
  side: DiffSide;
  line: number;
  file: string | undefined;
}

interface LookProps {
  /**
   * `"split"` puts the two texts side by side, `"unified"` into one column. `"auto"` is split from 56rem
   * of its own width. Below 40rem split is unified, too: neither side would have room. Default `"auto"`.
   */
  layout?: "split" | "unified" | "auto" | undefined;
  /** Marks the words that changed in a line. Default `true`. */
  words?: boolean | undefined;
  /** How many equal lines show round a change. Default `3`, and all of them in prose. */
  context?: number | undefined;
  /** Lets long lines go on below. Without it they scroll sideways, both sides together. Default `false`. */
  wrap?: boolean | undefined;
  /** Takes lines for equal that differ only in spaces. Not for a patch, which is made. Default `false`. */
  ignoreWhitespace?: boolean | undefined;
  /** For text that people read: no numbers, no colours, struck and underlined words. Default `false`. */
  prose?: boolean | undefined;
  /** What it is written in, such as `"tsx"`. Default: the ending of the file's name. */
  language?: CodeLanguage | (string & {}) | undefined;
  /**
   * Your own highlighter: it gives the pieces of each line. Each file is coloured once it comes into
   * sight, and a short one at once. Default: `highlightCode`.
   */
  highlight?: ((code: string, language: string | undefined) => CodeToken[][]) | undefined;
  /** The text: `sm` 12px, `md` 13px. Prose is a step larger. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Above so many changed lines a file says how many there are, and shows them on a press. Default `1500`. */
  limit?: number | undefined;
  /** Shows a button that folds a file, and folds the ones that were viewed. Default `false`. */
  collapsible?: boolean | undefined;
  /** What stands below single lines, such as comments. */
  notes?: readonly DiffNote[] | undefined;
  /** Makes the number of each line a button. For writing a comment, or for a link to the line. */
  onLineClick?: ((place: DiffLinePlace, event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<DiffViewerLabels> | undefined;
}

// ---- The figures.

export interface DiffStatsOwnProps {
  /** How many lines came. */
  added: number;
  /** How many lines went. */
  removed: number;
  /** What a screen reader says. Default `"12 lines added, 3 removed"`. */
  label?: string | undefined;
}

export type DiffStatsProps = DiffStatsOwnProps & Omit<PartProps<"span">, "children">;

/** How many of the five blocks each side has: at least one where there is anything at all, and as many for as much. */
function shares(added: number, removed: number): [number, number] {
  const all = added + removed;
  if (all <= 5) return [added, removed];
  const share = (lines: number) => Math.max(Math.floor((lines / all) * 5), lines ? 1 : 0);
  return [share(added), share(removed)];
}

/** How much changed: "+12 −3", with five small blocks that show the share of each. */
export const DiffStats = forwardRef<HTMLSpanElement, DiffStatsProps>(function DiffStats(
  { added, removed, label = defaultLabels.stats(added, removed), ...props },
  ref,
) {
  const [green, red] = shares(added, removed);
  return usePart(
    "span",
    "diff-stats",
    "relative inline-flex shrink-0 items-center gap-1.5 font-medium text-xs tabular-nums",
    {
      ...props,
      children: (
        <>
          <span data-slot="diff-stats-text" className="sr-only" suppressHydrationWarning>
            {label}
          </span>
          <span
            aria-hidden="true"
            dir="ltr"
            data-slot="diff-stats-added"
            className="text-success"
            suppressHydrationWarning
          >
            {`+${number(added)}`}
          </span>
          <span
            aria-hidden="true"
            dir="ltr"
            data-slot="diff-stats-removed"
            className="text-destructive"
            suppressHydrationWarning
          >
            {`−${number(removed)}`}
          </span>
          <span aria-hidden="true" data-slot="diff-stats-blocks" className="flex gap-0.5">
            {[0, 1, 2, 3, 4].map((place) => (
              <span
                key={place}
                data-slot="diff-stats-block"
                className={cn(
                  "size-2 rounded-[1px] border [print-color-adjust:exact]",
                  place < green
                    ? "border-success bg-success forced-colors:bg-[CanvasText]"
                    : place < green + red
                      ? "border-destructive bg-destructive forced-colors:bg-[Canvas]"
                      : "border-border bg-muted forced-colors:border-[GrayText]",
                )}
              />
            ))}
          </span>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

// ---- Comments.

export type DiffCommentsProps = PartProps<"div">;

/** A card for the comments on a line, or for the field to write one: the `content` of a note. */
export const DiffComments = forwardRef<HTMLDivElement, DiffCommentsProps>(
  function DiffComments(props, ref) {
    return usePart(
      "div",
      "diff-comments",
      "flex max-w-2xl min-w-0 flex-col gap-3 rounded-lg border-(length:--glowyx-line,1px) border-border bg-card p-3 text-card-foreground text-sm shadow-xs wrap-anywhere",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

// ---- The lines.

const textSizes = { sm: "text-xs/5", md: "text-[0.8125rem]/5.5" };
/** With buttons in them, lines are as high as a finger or a shaking hand needs. */
const roomySizes = { sm: "text-xs/6", md: "text-[0.8125rem]/6" };

/** The fill behind a line and, a step deeper, behind its number. Opaque, as text scrolls below that one. */
const lineFills = {
  same: "",
  added: "bg-success/10",
  removed: "bg-destructive/10",
};
const numberFills = {
  same: "bg-[color-mix(in_oklab,--theme(--color-muted)_60%,--theme(--color-card))] text-muted-foreground",
  added:
    "bg-[color-mix(in_oklab,--theme(--color-success)_18%,--theme(--color-card))] text-card-foreground",
  removed:
    "bg-[color-mix(in_oklab,--theme(--color-destructive)_18%,--theme(--color-card))] text-card-foreground",
};
const wordFills = {
  same: "",
  // Forced colours take the fill away, so there a line marks the words.
  added: "bg-success/28 forced-colors:underline",
  removed: "bg-destructive/28 forced-colors:underline",
};
const signs = { same: "", added: "+", removed: "-" };

/** How wide a text is, in letters of one width. Chinese, Japanese and Korean ones take two. */
function lettersOf(text: string): number {
  let letters = 0;
  for (const letter of text) {
    letters += letter === "\t" ? 2 : (letter.codePointAt(0) as number) > 0x2e7f ? 2 : 1;
  }
  return letters;
}

/** A wrapped line goes on behind its own indent, but for a deep one, which would leave a phone no room. */
function hangingIndent(text: string): CSSProperties {
  const indent = Math.min(lettersOf(/^\s*/.exec(text)?.[0] ?? ""), 12) + 2;
  return { paddingLeft: `calc(0.75rem + ${indent}ch)`, textIndent: `-${indent}ch` };
}

const CHUNK = 20;

/** What all rows of one file know. It stays the same while only a comment changes. */
interface Sheet {
  labels: DiffViewerLabels;
  file: string | undefined;
  split: boolean;
  wrap: boolean;
  words: boolean;
  colors: LineColors | undefined;
  onLineClick: LookProps["onLineClick"];
}

function LineNumber({
  sheet,
  line,
  side,
  isStop = false,
}: {
  sheet: Sheet;
  line: DiffLine | undefined;
  side: DiffSide;
  /** Whether Tab leads to it. */
  isStop?: boolean | undefined;
}) {
  const { split, labels, onLineClick, file } = sheet;
  const value = line?.[side];
  const kind = line?.kind ?? "same";
  // In one column the sign stands behind the second number.
  const sign = split || side === "after" ? signs[kind] : undefined;
  const inner = cn(
    "block w-full select-none whitespace-nowrap px-2 text-end tabular-nums before:content-[attr(data-line)]",
    sign !== undefined &&
      "pe-1.5 after:inline-block after:w-[2ch] after:font-semibold after:content-[attr(data-sign)]",
  );
  // Of a line that is there twice, only the new number is a button when both stand side by side.
  const isButton =
    onLineClick && value !== undefined && (split || kind !== "same" || side === "after");
  return (
    <td
      data-slot="diff-viewer-number"
      className={cn(
        "p-0 align-top [print-color-adjust:exact]",
        line || !split ? numberFills[kind] : "bg-muted/50",
        !split && !sheet.wrap && "sticky z-1",
        // It lies on the line that shows the focus of its row, so it draws its own part of that.
        !split &&
          !sheet.wrap && [
            "group-focus-visible/diff-row:shadow-ring",
            side === "before"
              ? "group-focus-visible/diff-row:[box-shadow:inset_0_var(--glowyx-ring-width,3px)_var(--tw-shadow-color),inset_0_calc(var(--glowyx-ring-width,3px)*-1)_var(--tw-shadow-color),inset_var(--glowyx-ring-width,3px)_0_var(--tw-shadow-color)]"
              : "group-focus-visible/diff-row:[box-shadow:inset_0_var(--glowyx-ring-width,3px)_var(--tw-shadow-color),inset_0_calc(var(--glowyx-ring-width,3px)*-1)_var(--tw-shadow-color)]",
          ],
        !split && !sheet.wrap && (side === "before" ? "left-0" : "left-(--glowyx-diff-viewer-old)"),
        split && side === "after" && "border-border border-l",
      )}
    >
      {isButton ? (
        <button
          type="button"
          data-slot="diff-viewer-line"
          data-side={side}
          data-line={value}
          data-sign={sign}
          aria-label={labels.line(side, value)}
          tabIndex={isStop ? 0 : -1}
          onClick={(event) => onLineClick({ side, line: value, file }, event)}
          className={cn(
            inner,
            "cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent font-[inherit] text-inherit",
            "hover:bg-primary hover:text-primary-foreground",
            "focus-visible:relative focus-visible:z-2 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
          )}
          suppressHydrationWarning
        />
      ) : (
        (value !== undefined || sign) && (
          <span
            data-slot="diff-viewer-figure"
            data-line={value ?? ""}
            data-sign={sign}
            className={inner}
          />
        )
      )}
    </td>
  );
}

function Pieces({ pieces, kind }: { pieces: readonly DiffPiece[]; kind: DiffLine["kind"] }) {
  return pieces.map(({ text, kind: color, changed }, place) => {
    // On the deeper fill the colours would be hard to read, so the text's own takes their place.
    const classes = changed ? cn("rounded-[2px]", wordFills[kind]) : codeTokenClasses[color];
    return classes ? (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: a piece is known by its place alone
        key={place}
        {...(changed && { "data-slot": "diff-viewer-word" })}
        className={classes}
      >
        {text}
      </span>
    ) : (
      text
    );
  });
}

function LineText({
  sheet,
  line,
  side,
}: {
  sheet: Sheet;
  line: DiffLine | undefined;
  side: DiffSide;
}) {
  const { split, wrap, words, colors, labels } = sheet;
  if (!line) return <td data-slot="diff-viewer-code" className="bg-muted/50 p-0" />;
  const { kind, noNewline } = line;
  // Its carriage return belongs to the line's end and would only show as a gap.
  const text = line.text.replace(/\r$/, "");
  const own = kind === "removed" || (split && side === "before") ? "before" : "after";
  const tokens = colors?.[own].get(line[own] as number);
  return (
    <td
      data-slot="diff-viewer-code"
      data-side={side}
      className={cn(
        "relative h-[1lh] p-0 text-left align-top [print-color-adjust:exact]",
        lineFills[kind],
        split && !wrap && "overflow-clip",
        "in-data-[selecting=after]:data-[side=before]:select-none in-data-[selecting=before]:data-[side=after]:select-none",
      )}
    >
      {kind !== "same" && (
        <span data-slot="diff-viewer-said" className="sr-only select-none">
          {`${labels[kind]} `}
        </span>
      )}
      <span
        data-slot="diff-viewer-row-text"
        style={wrap ? hangingIndent(text) : undefined}
        className={cn(
          "inline-block px-3 [tab-size:2]",
          wrap ? "max-w-full whitespace-pre-wrap wrap-anywhere" : "whitespace-pre",
          split && !wrap && "translate-x-[calc(var(--glowyx-diff-viewer-x,0px)*-1)]",
        )}
      >
        <span data-slot="diff-viewer-text">
          <Pieces pieces={piecesOfLine(text, tokens, words ? line.words : undefined)} kind={kind} />
        </span>
        {noNewline && (
          <span
            data-slot="diff-viewer-end"
            className="ms-3 select-none font-sans text-muted-foreground"
          >
            {labels.noNewline}
          </span>
        )}
      </span>
    </td>
  );
}

type OpenLines = (gap: GapBlock, top: number, bottom: number, button: HTMLElement) => void;

/** The row that says how many lines are hidden, with the buttons that show them. */
function Gap({
  gap,
  sheet: { labels },
  isFirst,
  isLast,
  onOpen,
}: {
  gap: GapBlock;
  sheet: Sheet;
  isFirst: boolean;
  isLast: boolean;
  onOpen: OpenLines;
}) {
  const { count, first, last, section } = gap;
  if (!first || !last) {
    return (
      <span
        data-slot="diff-viewer-gap-text"
        className="min-w-0 truncate px-3"
        suppressHydrationWarning
      >
        {[count > 0 && labels.hidden(count), section].filter(Boolean).join(" · ")}
      </span>
    );
  }
  const some = count > CHUNK;
  return (
    <>
      {some && !isFirst && (
        <IconButton
          key="after"
          size="xs"
          label={labels.showAfter(CHUNK, (first.after as number) - 1)}
          onClick={(event) => onOpen(gap, CHUNK, 0, event.currentTarget)}
        >
          <ArrowDownIcon />
        </IconButton>
      )}
      {some && !isLast && (
        <IconButton
          key="before"
          size="xs"
          label={labels.showBefore(CHUNK, (last.after as number) + 1)}
          onClick={(event) => onOpen(gap, 0, CHUNK, event.currentTarget)}
        >
          <ArrowUpIcon />
        </IconButton>
      )}
      <Button
        key="all"
        variant="ghost"
        size="sm"
        className="h-6 min-w-0 px-2 font-normal text-xs text-muted-foreground"
        onClick={(event) => onOpen(gap, count, 0, event.currentTarget)}
        suppressHydrationWarning
      >
        {labels.showHidden(count)}
      </Button>
    </>
  );
}

/** Of a selection that holds several lines, only their text: no numbers, no other side, no tabs between. */
function copyLines(event: ClipboardEvent<HTMLTableElement>) {
  const table = event.currentTarget;
  const selection = table.ownerDocument.getSelection();
  if (!selection || selection.isCollapsed) return;
  if (!table.contains(selection.anchorNode) || !table.contains(selection.focusNode)) return;
  const side = table.dataset.selecting;
  const lines: string[] = [];
  for (const text of table.querySelectorAll<HTMLElement>("[data-slot=diff-viewer-text]")) {
    const own = text.closest<HTMLElement>("td")?.dataset.side;
    if (side && own !== side) continue;
    for (let i = 0; i < selection.rangeCount; i += 1) {
      const range = selection.getRangeAt(i);
      if (!range.intersectsNode(text)) continue;
      const part = table.ownerDocument.createRange();
      part.selectNodeContents(text);
      if (part.comparePoint(range.startContainer, range.startOffset) === 0) {
        part.setStart(range.startContainer, range.startOffset);
      }
      if (part.comparePoint(range.endContainer, range.endOffset) === 0) {
        part.setEnd(range.endContainer, range.endOffset);
      }
      lines.push(part.toString());
      break;
    }
  }
  if (lines.length === 0) return;
  event.clipboardData.setData("text/plain", lines.join("\n"));
  event.preventDefault();
}

/** Below a table that scrolls, a row across it stays in sight. */
const wideIn = ({ split, wrap }: Sheet) => !split && !wrap && "sticky left-0 w-[100cqi]";

function Notes({ notes, sheet }: { notes: readonly DiffNote[]; sheet: Sheet }) {
  return (
    <div
      dir="auto"
      data-slot="diff-viewer-note"
      className={cn("flex min-w-0 flex-col gap-2 p-3 font-sans text-sm", wideIn(sheet))}
    >
      {notes.map(({ content }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two comments on a line differ in nothing else
        <Fragment key={i}>{content}</Fragment>
      ))}
    </div>
  );
}

/** One row, and what stands below it. Only one with comments is drawn again when these change. */
const Row = memo(function Row({
  sheet,
  before,
  after,
  change,
  changes,
  oldNotes,
  newNotes,
}: {
  sheet: Sheet;
  /** The line on each side. One that didn't change is on both. */
  before: DiffLine | undefined;
  after: DiffLine | undefined;
  /** Which change begins here, from 1, and how many there are. */
  change: number | undefined;
  changes: number | undefined;
  oldNotes: readonly DiffNote[] | undefined;
  newNotes: readonly DiffNote[] | undefined;
}) {
  const { split, labels, onLineClick } = sheet;
  const line = (before ?? after) as DiffLine;
  const isStop = change === 1;
  const found = split
    ? [oldNotes, newNotes]
    : [oldNotes && newNotes ? [...oldNotes, ...newNotes] : (oldNotes ?? newNotes)];
  return (
    <>
      <tr
        data-slot="diff-viewer-row"
        data-kind={split && before !== after ? "changed" : line.kind}
        data-after={after?.after}
        data-change={change === undefined ? undefined : ""}
        {...(change !== undefined &&
          !onLineClick && {
            tabIndex: isStop ? 0 : -1,
            "aria-label": labels.change(change, changes as number),
          })}
        className="group/diff-row scroll-my-16 outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-[calc(var(--glowyx-ring-width,3px)*-1)]"
        suppressHydrationWarning
      >
        {split ? (
          <>
            <LineNumber sheet={sheet} line={before} side="before" isStop={isStop} />
            <LineText sheet={sheet} line={before} side="before" />
            <LineNumber sheet={sheet} line={after} side="after" isStop={isStop && !before} />
            <LineText sheet={sheet} line={after} side="after" />
          </>
        ) : (
          <>
            <LineNumber sheet={sheet} line={line} side="before" isStop={isStop} />
            <LineNumber sheet={sheet} line={line} side="after" isStop={isStop} />
            <LineText sheet={sheet} line={line} side="after" />
          </>
        )}
      </tr>
      {(oldNotes || newNotes) && (
        <tr data-slot="diff-viewer-notes">
          {found.map((own, i) => (
            <td
              // biome-ignore lint/suspicious/noArrayIndexKey: the two sides never change places
              key={i}
              data-slot="diff-viewer-notes-cell"
              colSpan={split ? 2 : 3}
              className={cn(
                "border-border border-y bg-muted/40 p-0 align-top",
                i === 1 && "border-l",
              )}
            >
              {own && <Notes notes={own} sheet={sheet} />}
            </td>
          ))}
        </tr>
      )}
    </>
  );
});

function Lines({
  blocks,
  sheet: shared,
  split,
  notes,
  size,
  onOpen,
}: {
  blocks: readonly DiffBlock[];
  sheet: Omit<Sheet, "split">;
  split: boolean;
  notes: ReadonlyMap<string, readonly DiffNote[]>;
  size: "sm" | "md";
  onOpen: OpenLines;
}) {
  const sheet = useMemo<Sheet>(() => ({ ...shared, split }), [shared, split]);
  const { wrap, labels, file, onLineClick } = sheet;
  const lines = blocks.flatMap((block) => (block.type === "lines" ? block.lines : []));
  const digits = String(Math.max(lastNumber(lines, "before"), lastNumber(lines, "after"))).length;
  // The table of two sides stays where it is, and only the text in it moves: with one box to scroll for
  // both, they can't drift apart. What is around the table is as wide as the longest line needs.
  const letters =
    split && !wrap ? lines.reduce((most, { text }) => Math.max(most, lettersOf(text)), 0) : 0;
  const style = {
    "--glowyx-diff-viewer-old": `calc(${digits}ch + 1rem)`,
    "--glowyx-diff-viewer-new": `calc(${digits + 2}ch + 0.875rem + 1px)`,
    ...(split && {
      "--glowyx-diff-viewer-old": "var(--glowyx-diff-viewer-new)",
      ...(!wrap && {
        width: `calc(100cqi + max(0px, ${letters + 1}ch + 1.5rem - 50cqi + var(--glowyx-diff-viewer-new)))`,
      }),
    }),
  } as CSSProperties;
  const notesOf = (line: DiffLine | undefined, side: DiffSide) =>
    line?.[side] === undefined ? undefined : notes.get(`${side}:${line[side]}`);
  const drawn = blocks.map((block): readonly SplitRow[] =>
    block.type === "gap" ? [] : split ? splitRows(block.lines) : block.lines.map(rowOf),
  );
  const starts = numberChanges(drawn);
  const drawRow = (row: SplitRow) => {
    const [before, after] = row;
    const change = starts.get(row);
    return (
      <Row
        key={`${before?.before ?? "-"}:${after?.after ?? "-"}`}
        {...{ sheet, before, after, change }}
        changes={change && starts.size}
        oldNotes={notesOf(before, "before")}
        newNotes={notesOf(after, "after")}
      />
    );
  };

  // The keys move the one stop for Tab by themselves, and the row that has it may be gone by now.
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const rows = table.current;
    const stops = rows?.querySelectorAll<HTMLElement>(stopSelector);
    if (!rows || stops?.length === 1) return;
    const first = rows.querySelector<HTMLElement>("[data-change]");
    const next = [...(stops ?? [])].find((stop) => stop === stop.ownerDocument.activeElement);
    if (next ?? first) makeStop(next ?? stopIn(first as HTMLElement) ?? (first as HTMLElement));
  });

  const heads = split
    ? [labels.oldLine, labels.oldCode, labels.newLine, labels.newCode]
    : [labels.oldLine, labels.newLine, labels.code];
  const widths = split
    ? ["w-(--glowyx-diff-viewer-old)", "", "w-(--glowyx-diff-viewer-new)", ""]
    : ["w-(--glowyx-diff-viewer-old)", "w-(--glowyx-diff-viewer-new)", ""];
  const drawnTable = (
    <table
      ref={table}
      data-slot="diff-viewer-table"
      onCopy={copyLines}
      onPointerDown={(event: ReactPointerEvent<HTMLTableElement>) => {
        // The other button opens a menu, which may copy what is marked already.
        if (event.button !== 0) return;
        // While text is marked on one side, the other can't be: a table marks whole rows.
        const side = (event.target as Element).closest<HTMLElement>("td")?.dataset.side;
        const { dataset, ownerDocument } = event.currentTarget;
        if (!split || !side) {
          delete dataset.selecting;
          return;
        }
        // What is marked on one side reaches over the other, though it doesn't show there. A press on it
        // would drag that text away in place of marking anew.
        if (dataset.selecting && dataset.selecting !== side) {
          ownerDocument.getSelection()?.removeAllRanges();
        }
        dataset.selecting = side;
      }}
      className={cn(
        "border-collapse",
        split || wrap ? "w-full table-fixed" : "min-w-full",
        split && !wrap && "sticky left-0 w-[100cqi]",
      )}
    >
      <caption data-slot="diff-viewer-caption" className="sr-only">
        {labels.changes(file)}
      </caption>
      <colgroup>
        {widths.map((width, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: columns never change places
          <col key={i} data-slot="diff-viewer-column" className={width} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {heads.map((head, i) => (
            <th
              // biome-ignore lint/suspicious/noArrayIndexKey: as above
              key={i}
              scope="col"
              data-slot="diff-viewer-head"
              className={cn(
                "p-0",
                !split &&
                  !wrap &&
                  i < 2 &&
                  (i ? "min-w-(--glowyx-diff-viewer-new)" : "min-w-(--glowyx-diff-viewer-old)"),
              )}
            >
              <span data-slot="diff-viewer-head-text" className="sr-only">
                {head}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {blocks.map((block, i) =>
          block.type === "lines" ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: lines and gaps take turns
            <Fragment key={i}>{drawn[i]?.map(drawRow)}</Fragment>
          ) : (
            <tr key={`gap ${block.id}`} data-slot="diff-viewer-gap">
              <td
                data-slot="diff-viewer-gap-cell"
                colSpan={split ? 4 : 3}
                className="bg-muted/60 p-0 font-sans text-muted-foreground text-xs"
              >
                <div
                  data-slot="diff-viewer-gap-row"
                  className={cn("flex min-h-8 min-w-0 items-center gap-1 px-1", wideIn(sheet))}
                >
                  <Gap
                    gap={block}
                    sheet={sheet}
                    isFirst={i === 0}
                    isLast={i === blocks.length - 1}
                    onOpen={onOpen}
                  />
                </div>
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
  return (
    <ScrollBox
      label={labels.changes(file)}
      dir="ltr"
      onScroll={(event: UIEvent<HTMLElement>) => {
        const { style, scrollLeft } = event.currentTarget;
        style.setProperty("--glowyx-diff-viewer-x", `${scrollLeft}px`);
      }}
      className={cn("@container font-mono", (onLineClick ? roomySizes : textSizes)[size])}
    >
      <div data-slot="diff-viewer-lines" style={style}>
        {drawnTable}
      </div>
    </ScrollBox>
  );
}
/** A line of one column as a row, so that both layouts are drawn in one way. */
const rowOf = (line: DiffLine): SplitRow => [
  line.kind === "added" ? undefined : line,
  line.kind === "removed" ? undefined : line,
];

/** The rows with which a change begins, and which one it is, from 1. */
function numberChanges(blocks: readonly (readonly SplitRow[])[]): ReadonlyMap<SplitRow, number> {
  const starts = new Map<SplitRow, number>();
  for (const rows of blocks) {
    let was = false;
    for (const row of rows) {
      const is = row[0] !== row[1];
      if (is && !was) starts.set(row, starts.size + 1);
      was = is;
    }
  }
  return starts;
}

function lastNumber(lines: readonly DiffLine[], side: DiffSide): number {
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const value = lines[i]?.[side];
    if (value !== undefined) return value;
  }
  return 0;
}

const proseClasses = {
  same: "",
  added:
    "rounded-[2px] bg-success/15 text-foreground underline decoration-success decoration-2 underline-offset-3 [box-decoration-break:clone]",
  removed:
    "me-0.5 rounded-[2px] bg-destructive/10 text-muted-foreground line-through decoration-destructive [box-decoration-break:clone]",
};

function Prose({
  parts,
  size,
  labels,
}: {
  parts: readonly (readonly DiffLine[])[];
  size: "sm" | "md";
  labels: DiffViewerLabels;
}) {
  const paragraphs = parts.flatMap(proseOf);
  return (
    <div
      data-slot="diff-viewer-prose"
      className={cn(
        "relative flex max-w-prose flex-col p-4 wrap-anywhere",
        size === "sm" ? "text-sm/6" : "text-base/7",
      )}
    >
      {paragraphs.map((pieces, i) => {
        const isEmpty = pieces.every(({ text }) => !text.trim());
        return (
          <p
            // biome-ignore lint/suspicious/noArrayIndexKey: a paragraph is known by its place alone
            key={i}
            dir="auto"
            data-slot="diff-viewer-paragraph"
            // An empty line is the room between two paragraphs, and nothing to read.
            aria-hidden={isEmpty || undefined}
            className={cn("m-0", isEmpty && "h-[0.75lh]")}
          >
            {!isEmpty &&
              pieces.map(({ kind, text }, place) => {
                if (kind === "same") return text;
                const Word = kind === "added" ? "ins" : "del";
                return (
                  <Word
                    // biome-ignore lint/suspicious/noArrayIndexKey: as above
                    key={place}
                    data-slot="diff-viewer-change"
                    className={proseClasses[kind]}
                  >
                    <span data-slot="diff-viewer-said" className="sr-only select-none">
                      {` ${labels[kind]}: `}
                    </span>
                    {text}
                  </Word>
                );
              })}
          </p>
        );
      })}
    </div>
  );
}

// ---- The keys.

const FIELDS = "input,textarea,select,[contenteditable]:not([contenteditable=false])";

/** The place in a table that Tab leads to. */
const stopSelector =
  "[data-slot=diff-viewer-row][tabindex='0'],[data-slot=diff-viewer-line][tabindex='0']";

function makeStop(target: HTMLElement) {
  for (const other of target.closest("table")?.querySelectorAll<HTMLElement>(stopSelector) ?? []) {
    other.tabIndex = -1;
  }
  target.tabIndex = 0;
}

/** Puts the focus on a line, and makes it the one that Tab comes back to. */
function goTo(target: HTMLElement) {
  makeStop(target);
  target.focus({ preventScroll: true });
  target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}

const lineButton = "[data-slot=diff-viewer-line]";
const stopIn = (row: HTMLElement, side?: string) =>
  (side && row.querySelector<HTMLElement>(`${lineButton}[data-side=${side}]`)) ||
  row.querySelector<HTMLElement>(lineButton);

function handleKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const own = event.currentTarget;
  const target = event.target as HTMLElement;
  // What opens from a comment is elsewhere in the page, though React hands on its keys.
  if (event.nativeEvent.isComposing || !own.contains(target) || target.closest(FIELDS)) return;

  if (event.key === "n" || event.key === "p") {
    const all = own.closest("[data-slot=diff-viewer]") ?? own;
    const isNext = event.key === "n";
    const way = isNext ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING;
    const changes = [...all.querySelectorAll<HTMLElement>("[data-change]")].filter(
      (row) => row !== target && !row.contains(target) && target.compareDocumentPosition(row) & way,
    );
    const next = changes.at(isNext ? 0 : -1);
    if (next) {
      goTo(stopIn(next) ?? next);
      event.preventDefault();
    }
    return;
  }

  if (!target.matches(lineButton)) return;
  const row = target.closest("tr") as HTMLElement;
  const { side } = target.dataset;
  let next: HTMLElement | null | undefined;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const other = event.key === "ArrowLeft" ? "before" : "after";
    next = row.querySelector<HTMLElement>(`${lineButton}[data-side=${other}]`);
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const step = event.key === "ArrowDown" ? "nextElementSibling" : "previousElementSibling";
    for (let at = row[step]; at && !next; at = at[step]) next = stopIn(at as HTMLElement, side);
  } else return;
  event.preventDefault();
  if (next && next !== target) goTo(next);
}

// ---- One file.

export interface DiffFileOwnProps extends LookProps {
  /** One file of a patch, as `parsePatch` gives it. */
  file?: DiffPatchFile | undefined;
  /** The text from before, in place of `file`. */
  before?: string | undefined;
  /** The text as it is now. */
  after?: string | undefined;
  /** What stands in the header. Default: the name in `file`. Without either there is no header. */
  title?: string | undefined;
  /** What stands at the end of the header, such as a menu. */
  actions?: ReactNode | undefined;
  /** Whether the lines show, for a `collapsible` one. */
  open?: boolean | undefined;
  /** Whether they do at the start. Default: `true`, but for a file that was viewed. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Whether the tick in the header is set. The tick is there with any of these three. */
  viewed?: boolean | undefined;
  /** Whether it is at the start. */
  defaultViewed?: boolean | undefined;
  onViewedChange?: ((viewed: boolean) => void) | undefined;
}

export type DiffFileProps = DiffFileOwnProps &
  Omit<PartProps<"div">, keyof DiffFileOwnProps | "children">;

/** Up to so many letters are coloured at once, on a server too. */
const SHORT = 5000;
const noNotes: readonly DiffNote[] = [];

/** One file: a header with its name and how much changed, and the lines. DiffViewer draws one for each. */
export const DiffFile = forwardRef<HTMLDivElement, DiffFileProps>(function DiffFile(
  {
    file,
    before = "",
    after = "",
    title,
    actions,
    open: openProp,
    defaultOpen,
    onOpenChange,
    viewed: viewedProp,
    defaultViewed,
    onViewedChange,
    layout = "auto",
    words = true,
    prose = false,
    context = prose ? Number.POSITIVE_INFINITY : 3,
    wrap = false,
    ignoreWhitespace = false,
    language,
    highlight = highlightCode as NonNullable<LookProps["highlight"]>,
    size = "md",
    limit = 1500,
    collapsible = false,
    notes = noNotes,
    onLineClick,
    labels: ownLabels,
    ...props
  },
  ref,
) {
  const labels = useMemo(() => ({ ...defaultLabels, ...ownLabels }), [ownLabels]);
  const id = useId();
  const name = title ?? file?.file;

  // ---- What there is to show.
  const compared = useMemo(
    () => (file ? undefined : compareTexts(before, after, ignoreWhitespace)),
    [file, before, after, ignoreWhitespace],
  );
  const parts = useMemo(
    () => (compared ? [compared.lines] : (file?.hunks.map(({ lines }) => lines) ?? [])),
    [compared, file],
  );
  const added = countOf(parts, "added");
  const removed = countOf(parts, "removed");

  // ---- What is open.
  const hasTick =
    viewedProp !== undefined || defaultViewed !== undefined || onViewedChange !== undefined;
  const [viewed, setViewed] = useControllableState({
    value: viewedProp,
    defaultValue: defaultViewed ?? false,
    onValueChange: onViewedChange,
    name: "viewed",
  });
  const [isOpen, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen ?? !viewed,
    onValueChange: onOpenChange,
    name: "open",
  });
  // Whether the tick was set here or by the app. One that the app refuses folds nothing.
  const wasViewed = useRef(viewed);
  useIsomorphicLayoutEffect(() => {
    if (wasViewed.current === viewed) return;
    wasViewed.current = viewed;
    if (collapsible) setOpen(!viewed);
  });
  const open = !collapsible || isOpen;
  const [asked, setAsked] = useState(false);
  const isTooLong = added + removed > limit && !asked;
  // What was opened belongs to these two texts, and to no others.
  const [opened, setOpened] = useState<{ of: unknown; lines: OpenedLines }>({
    of: null,
    lines: {},
  });
  const openedLines = opened.of === compared ? opened.lines : {};

  // ---- How wide it is. Two marks in the page are as wide as the answer, so that a larger text counts.
  const root = useRef<HTMLElement>(null);
  const rootRef = useMergedRefs<HTMLElement>(ref as ForwardedRef<HTMLElement>, root);
  const [half, whole] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const isMiddle = useElementSize(half)?.width;
  const isWide = useElementSize(whole)?.width;
  const split = layout === "split" ? isMiddle !== 0 : layout === "auto" && Boolean(isWide);
  // A server can't measure. It draws both, and the style sheet shows the one that fits, or the page would
  // jump as it wakes up.
  const [hasWoken] = useState(useHydrated());
  const isEither = layout !== "unified" && !hasWoken && isMiddle === undefined;

  // ---- The colours.
  const seen = useInView(root, { once: true, rootMargin: "400px 0px" });
  const letters = useMemo(
    () => parts.reduce((sum, lines) => lines.reduce((all, { text }) => all + text.length, sum), 0),
    [parts],
  );
  const isShown = open && !isTooLong && !prose && (seen || letters <= SHORT);
  const written = language ?? /\.(\w+)$/.exec(name ?? "")?.[1]?.toLowerCase();
  const colors = useMemo(
    () => (isShown ? colorLines(parts, (code) => highlight(code, written)) : undefined),
    [isShown, parts, highlight, written],
  );

  const press = useStableCallback(onLineClick);
  const hasPress = onLineClick !== undefined;
  const sheet = useMemo(
    () => ({ labels, file: name, wrap, words, colors, onLineClick: hasPress ? press : undefined }),
    [labels, name, wrap, words, colors, hasPress, press],
  );

  // ---- What stands in place of the lines.
  const isEmpty = added + removed === 0;
  let instead: ReactNode;
  if (isEmpty && file) instead = labels.reasons[file.reason ?? "empty"];
  else if (isEmpty && compared?.onlySpaces) instead = labels.onlySpaces;
  else if (isEmpty && !compared?.ends) instead = labels.equal;
  const ends = compared?.ends;

  const places = new Map<string, DiffNote[]>();
  for (const note of notes) {
    if (note.file !== undefined && note.file !== name && note.file !== file?.file) continue;
    const key = `${note.side ?? "after"}:${note.line}`;
    places.set(key, [...(places.get(key) ?? []), note]);
  }
  const isKept = (line: DiffLine) =>
    places.has(`before:${line.before}`) || places.has(`after:${line.after}`);

  const openLines: OpenLines = (gap, top, bottom, button) => {
    const [oldTop, oldBottom] = openedLines[gap.id] ?? [0, 0];
    flushSync(() =>
      setOpened({
        of: compared,
        lines: { ...openedLines, [gap.id]: [oldTop + top, oldBottom + bottom] },
      }),
    );
    if (button.isConnected) return;
    // The button has done all it could. Whoever pressed it reads on where the lines appeared.
    const line = bottom ? (gap.last?.after as number) - bottom + 1 : gap.first?.after;
    const row = root.current?.querySelector<HTMLElement>(`tr[data-after="${line}"]`);
    if (row) goTo(stopIn(row) ?? row);
  };

  let body: ReactNode = null;
  if (instead) {
    body = (
      <p data-slot="diff-viewer-message" className={messageClasses}>
        {instead}
      </p>
    );
  } else if (isTooLong) {
    body = (
      <div data-slot="diff-viewer-message" className={messageClasses}>
        <span data-slot="diff-viewer-message-text" suppressHydrationWarning>
          {labels.tooMany(added + removed)}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            flushSync(() => setAsked(true));
            const first = root.current?.querySelector<HTMLElement>("[data-change]");
            if (first) goTo(stopIn(first) ?? first);
          }}
        >
          {labels.showChanges}
        </Button>
      </div>
    );
  } else if (!isEmpty && prose) {
    body = <Prose parts={parts} size={size} labels={labels} />;
  } else if (!isEmpty) {
    const blocks = file
      ? blocksOfHunks(file.hunks)
      : foldLines(compared?.lines ?? [], Math.max(0, context), openedLines, isKept);
    body = [true, false].map(
      (isSplit) =>
        (isEither || isSplit === split) && (
          <div
            key={String(isSplit)}
            data-slot="diff-viewer-layout"
            className={
              isEither
                ? eitherClasses[layout === "split" ? "split" : "auto"][isSplit ? 0 : 1]
                : undefined
            }
          >
            <Lines {...{ blocks, sheet, size }} split={isSplit} notes={places} onOpen={openLines} />
          </div>
        ),
    );
  }

  /** Comments on lines that a patch leaves out. Nobody would hear of them otherwise. */
  const lost = (file && open ? [...places.values()] : [])
    .flat()
    .filter(
      ({ side = "after", line }) => !parts.some((lines) => lines.some((it) => it[side] === line)),
    );

  const hasHeader = name !== undefined;
  const isMoved = file && (file.change === "renamed" || file.change === "copied");
  return usePart(
    "div",
    "diff-file",
    "@container relative w-full min-w-0 overflow-clip rounded-(--glowyx-diff-viewer-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground",
    {
      ...props,
      children: (
        <>
          <span
            ref={half as RefObject<HTMLSpanElement>}
            aria-hidden="true"
            data-slot="diff-file-width"
            className="absolute block h-px w-0 @[40rem]:w-px"
          />
          <span
            ref={whole as RefObject<HTMLSpanElement>}
            aria-hidden="true"
            data-slot="diff-file-width"
            className="absolute block h-px w-0 @[56rem]:w-px"
          />
          {hasHeader && (
            <div
              data-slot="diff-file-header"
              className={cn(
                "flex min-h-10 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5",
                open && (body || ends) && "border-border border-b",
              )}
            >
              <div
                data-slot="diff-file-name"
                className="flex min-w-0 flex-1 basis-40 items-center gap-2"
              >
                {collapsible && (
                  <IconButton
                    size="xs"
                    className="-ms-1"
                    label={labels.changes(name)}
                    tooltip={false}
                    aria-expanded={open}
                    aria-controls={open ? id : undefined}
                    onClick={() => setOpen(!open)}
                  >
                    <ChevronDownIcon
                      data-slot="diff-file-chevron"
                      className={cn(
                        "transition-transform duration-150 motion-reduce:transition-none",
                        !open && "-rotate-90 rtl:rotate-90",
                      )}
                    />
                  </IconButton>
                )}
                <span
                  data-slot="diff-file-title"
                  className={cn("min-w-0 wrap-anywhere text-[0.8125rem]/5", !prose && "font-mono")}
                >
                  {isMoved && title === undefined && (
                    <>
                      <span data-slot="diff-file-old" className="text-muted-foreground">
                        {file.oldFile}
                      </span>
                      <ArrowRightIcon
                        aria-hidden="true"
                        data-slot="diff-file-arrow"
                        className="mx-1.5 inline size-3.5 align-[-0.15em] text-muted-foreground rtl:rotate-180"
                      />
                    </>
                  )}
                  {name}
                </span>
                {file && file.change !== "modified" && (
                  <Badge variant="outline" className="shrink-0">
                    {labels.file[file.change]}
                  </Badge>
                )}
              </div>
              {!isEmpty && !prose && (
                <DiffStats added={added} removed={removed} label={labels.stats(added, removed)} />
              )}
              {hasTick && (
                <label
                  data-slot="diff-file-viewed"
                  className="flex min-h-6 cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 text-muted-foreground text-xs"
                >
                  <Checkbox checked={viewed} onCheckedChange={setViewed} />
                  {labels.viewed}
                </label>
              )}
              {actions}
            </div>
          )}
          {open && (
            <div id={id} data-slot="diff-file-body">
              {ends && (
                <p
                  data-slot="diff-viewer-line-ends"
                  className="m-0 border-border bg-muted/40 px-3 py-2 text-muted-foreground text-xs not-last:border-b"
                >
                  {labels.lineEnds(ends[0] as string, ends[1] as string)}
                </p>
              )}
              {body}
              {lost.length > 0 && (
                <div
                  data-slot="diff-viewer-lost"
                  className="flex flex-col gap-2 border-border border-t bg-muted/40 p-3 text-sm"
                >
                  {lost.map(({ side = "after", line, content }, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: two comments on a line differ in nothing else
                    <Fragment key={i}>
                      <span
                        data-slot="diff-viewer-lost-line"
                        className="text-muted-foreground text-xs"
                      >
                        {labels.line(side, line)}
                      </span>
                      {content}
                    </Fragment>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ),
    },
    rootRef as unknown as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-label": name ?? labels.changes(undefined),
      "data-size": size,
      "data-layout": prose ? "prose" : split ? "split" : "unified",
      onKeyDown: handleKeys,
    },
  );
});

/** Two sides, and one column, while only the style sheet knows how wide the page is. */
const eitherClasses = {
  split: ["hidden @[40rem]:block", "@[40rem]:hidden"],
  auto: ["hidden @[56rem]:block", "@[56rem]:hidden"],
};

const messageClasses =
  "m-0 flex min-h-20 flex-wrap items-center justify-center gap-3 px-4 py-6 text-center text-muted-foreground text-sm";

const countOf = (parts: readonly (readonly DiffLine[])[], kind: DiffLine["kind"]) =>
  parts.reduce(
    (sum, lines) => lines.reduce((all, line) => all + (line.kind === kind ? 1 : 0), sum),
    0,
  );

// ---- One file, or all files of a patch.

export interface DiffViewerOwnProps extends LookProps {
  /** The text from before. */
  before?: string | undefined;
  /** The text as it is now. */
  after?: string | undefined;
  /** What the two texts are, such as the file's name. It stands in the header. */
  title?: string | undefined;
  /**
   * What changed in the unified form that version control prints, in place of the two texts. It may hold
   * many files.
   */
  patch?: string | undefined;
  /** The names of the files that were viewed. With any of these three each file has a tick for it. */
  viewed?: readonly string[] | undefined;
  /** The names of those that were at the start. */
  defaultViewed?: readonly string[] | undefined;
  onViewedChange?: ((viewed: string[]) => void) | undefined;
}

export type DiffViewerProps = DiffViewerOwnProps &
  Omit<PartProps<"div">, keyof DiffViewerOwnProps | "children">;

const none: readonly string[] = [];

/**
 * Shows what changed between two texts, or in the files of a patch: side by side where there is room,
 * else in one column.
 */
export const DiffViewer = forwardRef<HTMLDivElement, DiffViewerProps>(function DiffViewer(
  {
    before,
    after,
    title,
    patch,
    viewed: viewedProp,
    defaultViewed,
    onViewedChange,
    layout,
    words,
    context,
    wrap,
    ignoreWhitespace,
    prose,
    language,
    highlight,
    size,
    limit,
    collapsible,
    notes,
    onLineClick,
    labels: ownLabels,
    ...props
  },
  ref,
) {
  const labels = { ...defaultLabels, ...ownLabels };
  const files = useMemo(() => (patch === undefined ? undefined : parsePatch(patch)), [patch]);
  const [viewed, setViewed] = useControllableState<readonly string[]>({
    value: viewedProp,
    defaultValue: defaultViewed ?? none,
    onValueChange: (next) => onViewedChange?.([...next]),
    name: "viewed",
  });
  const hasTick =
    viewedProp !== undefined || defaultViewed !== undefined || onViewedChange !== undefined;
  const shared = {
    ...{ layout, words, context, wrap, ignoreWhitespace, prose, language, highlight, size, limit },
    ...{ collapsible, notes, onLineClick, labels: ownLabels },
  };
  const tick = (name: string) =>
    hasTick && {
      viewed: viewed.includes(name),
      onViewedChange: (next: boolean) =>
        setViewed((last) => [...last.filter((it) => it !== name), ...(next ? [name] : [])]),
    };
  const all = files?.flatMap(({ hunks }) => hunks.map(({ lines }) => lines)) ?? [];
  return usePart(
    "div",
    "diff-viewer",
    "flex w-full min-w-0 flex-col gap-4",
    {
      ...props,
      children: files ? (
        <>
          {files.length > 1 && (
            <p
              data-slot="diff-viewer-summary"
              className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm"
            >
              <span data-slot="diff-viewer-files" suppressHydrationWarning>
                {labels.files(files.length)}
              </span>
              <DiffStats
                added={countOf(all, "added")}
                removed={countOf(all, "removed")}
                label={labels.stats(countOf(all, "added"), countOf(all, "removed"))}
              />
            </p>
          )}
          {files.map((file, i) => (
            // A patch of several commits may hold a file twice.
            // biome-ignore lint/suspicious/noArrayIndexKey: the name alone isn't enough
            <DiffFile key={`${file.file} ${i}`} file={file} {...shared} {...tick(file.file)} />
          ))}
          {files.length === 0 && (
            <p data-slot="diff-viewer-message" className={messageClasses}>
              {labels.equal}
            </p>
          )}
        </>
      ) : (
        <DiffFile
          {...{ before, after, title }}
          {...shared}
          {...(title !== undefined && tick(title))}
        />
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
