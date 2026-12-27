"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  diffObjects,
  listIds,
  type ObjectDiffEntry,
  type ObjectDiffKind,
  type ObjectDiffOptions,
  plainValue,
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
  /** Default "A value that holds itself was not followed." */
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
  circle: "A value that holds itself was not followed.",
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

/** What a path is made of, for writing a value without what is hidden or ignored in it. */
interface Writing {
  listKey: ObjectDiffOptions["listKey"];
  ignore: ((path: string[]) => boolean) | undefined;
  isHidden: (path: Path) => boolean;
}

/** A value as text. Inside a list or a record it looks like JSON, so that "1" and 1 differ. */
function write(value: unknown, path: Path, how: Writing, open: Set<unknown>): string {
  const plain = plainValue(value);
  const nested = open.size > 0;
  if (typeof plain === "string") return nested ? JSON.stringify(plain) : plain;
  if (typeof plain === "function") return "function";
  if (plain instanceof Date) {
    return Number.isNaN(plain.getTime()) ? "Invalid Date" : plain.toISOString();
  }
  if (typeof plain !== "object" || plain === null) return String(plain);
  if (open.has(value)) return "…";
  open.add(value);
  const inner = (item: unknown, at: Path) =>
    how.isHidden(at) ? "•••" : write(item, at, how, open);
  const skipped = (at: Path) => how.ignore?.(at.map(String)) ?? false;
  let text: string;
  if (Array.isArray(plain)) {
    const ids = listIds(plain, path, how.listKey);
    const items = plain.flatMap((item, i) => {
      const at = [...path, ids?.[i] ?? i];
      return skipped(at) ? [] : [inner(item, at)];
    });
    text = `[${items.join(", ")}]`;
  } else {
    const items = Object.entries(plain).flatMap(([key, item]) => {
      const at = [...path, key];
      return skipped(at) ? [] : [`${JSON.stringify(key)}: ${inner(item, at)}`];
    });
    text = `{${items.join(", ")}}`;
  }
  open.delete(value);
  return text;
}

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
  text,
  special,
  words,
}: {
  text: string;
  special: boolean;
  words: ObjectDiffLabels;
}) {
  const [all, setAll] = useState(false);
  const long = text.length > LONG;
  return (
    <span data-slot="object-diff-value" data-special={special ? "" : undefined}>
      <bdi
        className={cn("break-all font-mono", special && "text-muted-foreground italic")}
        data-slot="object-diff-text"
      >
        {long && !all ? `${text.slice(0, LONG)}…` : text}
      </bdi>
      {long && (
        <Button
          variant="link"
          size="sm"
          data-slot="object-diff-all"
          className="h-6 px-1"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? words.showLess : words.showAll}
        </Button>
      )}
    </span>
  );
}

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

  const circles: Path[] = [];
  const entries = diffObjects(before, after, {
    listKey,
    ignore,
    same: !only.on,
    onCircle: (path) => circles.push(path),
  });
  const circle = circles.length > 0;
  const shown = entries.slice(0, limit);
  const number = (count: number) => new Intl.NumberFormat(locale).format(count);
  const counts = (["changed", "added", "removed", "moved"] as const).flatMap((kind) => {
    const count = entries.filter((entry) => entry.kind === kind).length;
    return count ? [words[kind](number(count))] : [];
  });
  const heading = counts.join(", ") || words.none;

  const isHidden = (path: Path) => {
    const names = path.map(String);
    return names.some((_, at) => hidden?.(names.slice(0, at + 1)));
  };
  const how: Writing = { listKey, ignore, isHidden };

  // Looked at after every draw that brings other entries: a button in a line may be gone with them.
  useFocusHandover(root, entries, () => {
    const at = wanted.current;
    if (at === undefined) return root.current;
    return root.current?.querySelectorAll<HTMLElement>("[data-slot=object-diff-line]")[at];
  });

  // What the button for more asked for holds for the draw that it brought, and no longer.
  useEffect(() => {
    wanted.current = undefined;
  });

  const shownValue = (value: unknown, path: Path) => {
    const special = value === null || value === undefined || value === "";
    const text = value === "" ? words.emptyText : write(value, path, how, new Set());
    return <Value text={text} special={special} words={words} />;
  };

  const line = (entry: ObjectDiffEntry, name: ReactNode) => {
    const { kind, path } = entry;
    let said: ReactNode;
    if (kind === "moved") {
      said = words.wasMoved(
        number((entry.before as number) + 1),
        number((entry.after as number) + 1),
      );
    } else if (isHidden(path)) {
      said = words.hidden(kind);
    } else if (kind === "removed") {
      said = (
        <>
          {shownValue(entry.before, path)}, {words.wasRemoved}
        </>
      );
    } else {
      said = (
        <>
          {shownValue(entry.after, path)}
          {kind === "added" && `, ${words.wasAdded}`}
          {kind === "changed" && (
            <>
              , {words.before} {shownValue(entry.before, path)}
            </>
          )}
        </>
      );
    }
    return (
      <div
        key={kind}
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
          <bdi data-slot="object-diff-path" className="font-medium">
            {name}
          </bdi>
          : {said}
        </span>
      </div>
    );
  };

  const nameOf = (path: Path, own: ReactNode) => labelOf?.(path.map(String)) ?? own;

  const tree = (branch: Branch): ReactNode => (
    <ul data-slot="object-diff-level" className="grid gap-1 ps-4">
      {[...branch.below].map(([part, child]) => (
        <li key={part} data-slot="object-diff-item">
          {child.entries.length ? (
            child.entries.map((entry) => line(entry, nameOf(child.path, part)))
          ) : (
            <bdi data-slot="object-diff-branch" className="ms-5 font-medium">
              {nameOf(child.path, part)}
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
              {line(entry, nameOf(entry.path, entry.path.join(", ")))}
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
