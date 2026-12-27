"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  diffObjects,
  isHiddenPath,
  type ObjectDiffEntry,
  type ObjectDiffKind,
  type ObjectDiffOptions,
  writeEntry,
} from "../../lib/object-diff-math.js";
import { Button } from "./button.js";
import { Switch } from "./switch.js";

export interface ObjectDiffLabels {
  /** The parts of the heading. Default "3 changed". */
  changed: (count: string) => string;
  /** Default "1 added". */
  added: (count: string) => string;
  /** Default "1 removed". */
  removed: (count: string) => string;
  /** Default "1 moved". */
  moved: (count: string) => string;
  /** Default "Nothing changed". */
  none: string;
  /** Default "Only what changed". */
  onlyChanged: string;
  /** Before the old value. Default "before". */
  before: string;
  /** Behind a new value. Default "added". */
  wasAdded: string;
  /** Default "removed". */
  wasRemoved: string;
  /** Default "moved from place 3 to place 1". */
  wasMoved: (from: string, to: string) => string;
  /** For a value that isn't shown. Default "changed, not shown". */
  hidden: (kind: ObjectDiffKind | "same") => string;
  /** Default "empty text". */
  emptyText: string;
  /** Default "Show all". */
  showAll: string;
  /** Default "Show less". */
  showLess: string;
  /** Default "Show 100 more of 9,900". */
  more: (next: string, left: string) => string;
  /** Default "A value that holds itself, or lies very deep, was not followed." */
  circle: string;
}

export interface ObjectDiffOwnProps {
  /** What it was. */
  before: unknown;
  /** What it is. */
  after: unknown;
  /** A list of paths, or lists inside lists. Default `"list"`. */
  view?: "tree" | "list" | undefined;
  /** Leaves out what is the same; a switch lets people choose. Default `true`. */
  onlyChanged?: boolean | undefined;
  /** The property that tells the items of a list apart, or a function for each list. Default: their places. */
  listKey?: ObjectDiffOptions["listKey"] | undefined;
  /** Leaves out what this is true for. Default: nothing. */
  ignore?: ((path: string[]) => boolean) | undefined;
  /** The words for a path. Default: its keys with commas. */
  labelOf?: ((path: string[]) => ReactNode) | undefined;
  /** Values that are never written, such as passwords; all below such a path too. Default: none. */
  hidden?: ((path: string[]) => boolean) | undefined;
  /** The text and the space. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of the counts. Default: the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. Default: English. */
  labels?: Partial<ObjectDiffLabels> | undefined;
}

export type ObjectDiffProps = ObjectDiffOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof ObjectDiffOwnProps>;

const defaultLabels: ObjectDiffLabels = {
  changed: (count) => `${count} changed`,
  added: (count) => `${count} added`,
  removed: (count) => `${count} removed`,
  moved: (count) => `${count} moved`,
  none: "Nothing changed",
  onlyChanged: "Only what changed",
  before: "before",
  wasAdded: "added",
  wasRemoved: "removed",
  wasMoved: (from, to) => `moved from place ${from} to place ${to}`,
  hidden: (kind) => (kind === "same" ? "not shown" : `${kind}, not shown`),
  emptyText: "empty text",
  showAll: "Show all",
  showLess: "Show less",
  more: (next, left) => `Show ${next} more of ${left}`,
  circle: "A value that holds itself, or lies very deep, was not followed.",
};

/** How many lines come at once, and how much of a value shows at first. */
const STEP = 100;
const LONG = 200;

const signs = { added: "+", removed: "−", changed: "~", moved: "↕", same: "" };

const toneClasses = {
  added: "text-success",
  removed: "text-destructive",
  changed: "text-warning",
  moved: "text-muted-foreground",
  same: "",
};

type Path = (string | number)[];

interface Branch {
  path: Path;
  entries: ObjectDiffEntry[];
  below: Map<string | number, Branch>;
}

/** The entries as they stand inside each other. */
function branches(entries: readonly ObjectDiffEntry[]): Branch {
  const root: Branch = { path: [], entries: [], below: new Map() };
  for (const entry of entries) {
    let branch = root;
    entry.path.forEach((part, at) => {
      let next = branch.below.get(part);
      if (!next) {
        next = { path: entry.path.slice(0, at + 1), entries: [], below: new Map() };
        branch.below.set(part, next);
      }
      branch = next;
    });
    branch.entries.push(entry);
  }
  return root;
}

/** A value, cut after some lines with a button for the whole of it. */
function Value({
  value,
  text,
  describedBy,
  words,
}: {
  value: unknown;
  text: string;
  /** What the button is about: the path, and "before" for the old value. */
  describedBy: string;
  words: ObjectDiffLabels;
}) {
  const [all, setAll] = useState(false);
  const special = value === null || value === undefined || value === "";
  const long = text.length > LONG;
  return (
    <span data-slot="object-diff-value" data-special={special ? "" : undefined}>
      <bdi
        className={cn(
          "whitespace-pre-wrap wrap-anywhere font-mono",
          special && "text-muted-foreground italic",
        )}
        data-slot="object-diff-text"
      >
        {value === "" ? words.emptyText : long && !all ? `${text.slice(0, LONG)}…` : text}
      </bdi>
      {long && (
        <Button
          variant="link"
          size="sm"
          data-slot="object-diff-all"
          className="h-6 px-1"
          aria-expanded={all}
          aria-describedby={describedBy}
          onClick={() => setAll(!all)}
        >
          {all ? words.showLess : words.showAll}
        </Button>
      )}
    </span>
  );
}

interface LineProps {
  entry: ObjectDiffEntry;
  name: ReactNode;
  /** The values as texts, unless they are hidden. */
  texts: { before: string; after: string } | undefined;
  number: (count: number) => string;
  words: ObjectDiffLabels;
}

/** One change: its sign, its path, and what came of the value. */
function Line({ entry: { kind, before, after }, name, texts, number, words }: LineProps) {
  const id = useId();
  const old = texts && (
    <Value
      value={before}
      text={texts.before}
      describedBy={kind === "removed" ? id : `${id} ${id}-before`}
      words={words}
    />
  );
  return (
    <div
      data-slot="object-diff-line"
      data-kind={kind}
      tabIndex={-1}
      className="flex items-baseline gap-2 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <span
        aria-hidden="true"
        data-slot="object-diff-sign"
        className={cn("w-3 shrink-0 font-mono forced-colors:text-inherit", toneClasses[kind])}
      >
        {signs[kind]}
      </span>
      <span data-slot="object-diff-change" suppressHydrationWarning className="min-w-0">
        {name !== "" && (
          <>
            <bdi id={id} data-slot="object-diff-path" className="font-medium">
              {name}
            </bdi>
            {": "}
          </>
        )}
        {kind === "moved" ? (
          words.wasMoved(number((before as number) + 1), number((after as number) + 1))
        ) : !texts ? (
          words.hidden(kind)
        ) : kind === "removed" ? (
          <>
            {old}, {words.wasRemoved}
          </>
        ) : (
          <>
            <Value value={after} text={texts.after} describedBy={id} words={words} />
            {kind === "added" && `, ${words.wasAdded}`}
            {kind === "changed" && (
              <>
                , <span id={`${id}-before`}>{words.before}</span> {old}
              </>
            )}
          </>
        )}
      </span>
    </div>
  );
}

/** A key as people read it; an empty one can't be seen. */
const named = (part: string | number) => (part === "" ? '""' : part);

const sizeClasses = { sm: "gap-2 text-xs", md: "gap-3 text-sm" };

/**
 * What changed between two records or settings, path by path: added, removed, changed and moved, with
 * the old and the new value.
 */
export const ObjectDiff = forwardRef<HTMLDivElement, ObjectDiffProps>(function ObjectDiff(
  {
    before,
    after,
    view = "list",
    onlyChanged = true,
    listKey,
    ignore,
    labelOf,
    hidden,
    size = "md",
    locale: localeProp,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(localeProp);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const [only, setOnly] = useState({ given: onlyChanged, on: onlyChanged });
  if (only.given !== onlyChanged) setOnly({ given: onlyChanged, on: onlyChanged });
  const [limit, setLimit] = useState(STEP);
  /** The line that gets the focus when the button for more goes. */
  const wanted = useRef<number>(undefined);

  // Large records take a while, and the page around may be drawn at every letter.
  const { entries, circle } = useMemo(() => {
    const circles: Path[] = [];
    const entries = diffObjects(before, after, {
      listKey,
      ignore,
      hidden,
      same: !only.on,
      onCircle: (path) => circles.push(path),
    });
    return { entries, circle: circles.length > 0 };
  }, [before, after, listKey, ignore, hidden, only.on]);
  const shown = entries.slice(0, limit);
  const number = (count: number) => new Intl.NumberFormat(locale).format(count);
  const counts = (["changed", "added", "removed", "moved"] as const).flatMap((kind) => {
    const count = entries.filter((entry) => entry.kind === kind).length;
    return count ? [words[kind](number(count))] : [];
  });
  const heading = counts.join(", ") || words.none;

  // Looked at after every draw: a button in a line may be gone, and `shown` is always a new list.
  useFocusHandover(root, shown, () => {
    const at = wanted.current;
    if (at === undefined) return root.current;
    return root.current?.querySelectorAll<HTMLElement>("[data-slot=object-diff-line]")[at];
  });

  // What the button for more asked for holds for the draw that it brought, and no longer.
  useEffect(() => {
    wanted.current = undefined;
  });

  const line = (entry: ObjectDiffEntry, name: ReactNode) => (
    <Line
      key={entry.kind}
      entry={entry}
      name={name}
      texts={
        entry.kind === "moved" || isHiddenPath(entry.path, hidden)
          ? undefined
          : writeEntry(entry, { before, after }, { listKey, ignore, hidden })
      }
      number={number}
      words={words}
    />
  );

  const nameOf = (path: Path, own: ReactNode) => labelOf?.(path.map(String)) ?? own;

  const tree = (branch: Branch): ReactNode => (
    <ul data-slot="object-diff-level" className="grid gap-1 ps-[min(1rem,5%)]">
      {[...branch.below].map(([part, child]) => (
        <li key={JSON.stringify(part)} data-slot="object-diff-item">
          {child.entries.length ? (
            child.entries.map((entry) => line(entry, nameOf(child.path, named(part))))
          ) : (
            <bdi data-slot="object-diff-branch" className="ms-5 font-medium">
              {nameOf(child.path, named(part))}
            </bdi>
          )}
          {child.below.size > 0 && tree(child)}
        </li>
      ))}
    </ul>
  );

  const left = entries.length - shown.length;
  return (
    // biome-ignore lint/a11y/useSemanticElements: it takes the focus and every attribute of a div
    <div
      ref={ref}
      data-slot="object-diff"
      data-size={size}
      data-view={view}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      className={cn(
        "grid min-w-0 wrap-anywhere focus-visible:outline-hidden",
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      <div
        data-slot="object-diff-head"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <p id={id} data-slot="object-diff-counts" suppressHydrationWarning className="font-medium">
          {heading}
        </p>
        <label data-slot="object-diff-only" className="flex min-h-6 items-center gap-2">
          <Switch
            checked={only.on}
            onCheckedChange={(on: boolean) => setOnly({ given: onlyChanged, on })}
          />
          {words.onlyChanged}
        </label>
      </div>
      {circle && (
        <p data-slot="object-diff-circle" className="text-muted-foreground">
          {words.circle}
        </p>
      )}
      {view === "tree" ? (
        <>
          {shown.filter((entry) => !entry.path.length).map((entry) => line(entry, nameOf([], "")))}
          {tree(branches(shown.filter((entry) => entry.path.length)))}
        </>
      ) : (
        <ul data-slot="object-diff-list" className="grid gap-1">
          {shown.map((entry) => (
            <li key={JSON.stringify([entry.kind, entry.path])} data-slot="object-diff-item">
              {line(entry, nameOf(entry.path, entry.path.map(named).join(", ")))}
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <Button
          variant="outline"
          size="sm"
          data-slot="object-diff-more"
          suppressHydrationWarning
          className="justify-self-start"
          onClick={() => {
            wanted.current = shown.length;
            setLimit(limit + STEP);
          }}
        >
          {words.more(number(Math.min(STEP, left)), number(left))}
        </Button>
      )}
    </div>
  );
});
