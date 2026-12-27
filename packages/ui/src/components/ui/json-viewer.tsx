"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  ChevronUpIcon,
} from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useCopy } from "../../hooks/use-copy.js";
import { useDebouncedValue } from "../../hooks/use-debounced-value.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type UseTreeRow, useTree } from "../../hooks/use-tree.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { findText } from "../../lib/find-text.js";
import { type CodeTokenKind, codeTokenClasses } from "../../lib/highlight-code.js";
import {
  type JsonFault,
  type JsonKind,
  type JsonNode,
  type JsonTree,
  jsonText,
  jsonTree,
  parseJson,
  pathOf,
  plainValue,
  WHOLE,
  writtenValue,
} from "../../lib/json-nodes.js";
import { letterOf } from "../../lib/key-letter.js";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu.js";
import { CopyButton } from "./copy-button.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import { MenuItem } from "./menu.js";
import { SearchField } from "./search-field.js";
import { SearchHighlight } from "./search-highlight.js";

export interface JsonViewerLabels {
  /** What the whole is called when it has no `rootName`. Default `"everything"`. */
  whole: string;
  /** The size of an object. Default `"12 keys"`. */
  keys: (count: number) => string;
  /** The size of a list, for screen readers. Default `"340 entries"`. */
  entries: (count: number) => string;
  /** The kinds of values, for screen readers, who can't see the colours. */
  object: string;
  list: string;
  text: string;
  number: string;
  date: string;
  /** A value that holds itself. Default `"the same as items[0]"`. */
  circular: (place: string) => string;
  /** After a text that is cut, with its whole length. Default `"1,204 characters"`. */
  characters: (count: number) => string;
  /** Default `"Search"`. */
  search: string;
  /** Default `"3 of 12"`, and `"3 of more than 1,000"`. */
  matches: (current: number, total: number, isMore: boolean) => string;
  /** Default `"No matches"`. */
  noMatches: string;
  /** Where a search in a very large value has stopped. Default `"No matches in the first 1,000,000 lines"`. */
  noMatchesYet: (lines: number) => string;
  /** Default `"Previous match"`. */
  previous: string;
  /** Default `"Next match"`. */
  next: string;
  /** Default `"Open all"`. */
  openAll: string;
  /** Default `"Close all"`. */
  closeAll: string;
  /** Default `"Copy all"`. */
  copyAll: string;
  /** Default `"Copy value"`. */
  copyValue: string;
  /** Default `"Copy path"`. */
  copyPath: string;
  /** Said once it is on the clipboard. Default `"Copied"`. */
  copied: string;
  /** Default `"Not copied"`. */
  notCopied: string;
  /** Above a text that is no JSON. Default `"This is not valid JSON. It breaks at line 3, column 14."` */
  invalid: (line: number, column: number) => string;
  /** For a text with nothing in it. Default `"Nothing here"`. */
  empty: string;
}

export interface JsonViewerOwnProps {
  /** Any value, or JSON as a text. A text is read here, so that long numbers keep their digits. */
  value: unknown;
  /** The name of the tree, which every one needs: `"Response"`. */
  label: string;
  /** How many levels are open at first: 0 none, 1 the whole, `Infinity` all of them. Default `1`. */
  defaultOpenDepth?: number | undefined;
  /** The places that are open, such as `items[0]`. `"."` is the whole. */
  expanded?: readonly string[] | undefined;
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** What the whole is called, in its line and at the start of a copied path: `"response"`. */
  rootName?: string | undefined;
  /** What to look for, in keys and values. */
  search?: string | undefined;
  /** Default: nothing. */
  defaultSearch?: string | undefined;
  onSearchChange?: ((search: string) => void) | undefined;
  /** A row above with a search, and buttons to open, close and copy everything. Default `false`. */
  toolbar?: boolean | undefined;
  /** What people can copy from a line. Default `"both"`. */
  copy?: "value" | "path" | "both" | "none" | undefined;
  /** A longer text is cut, and opens on a press. Default `200`. */
  maxStringLength?: number | undefined;
  /** A longer list opens in parts of so many. Default `100`. */
  pageSize?: number | undefined;
  /** Puts the keys of every object in order. Default `false`: as they come. */
  sortKeys?: boolean | undefined;
  /** Whether texts stand in quotes. Default `true`. */
  quotes?: boolean | undefined;
  /** Draws a value your own way. Give undefined for those that stay as they are. */
  renderValue?: ((value: unknown, path: string) => ReactNode | undefined) | undefined;
  /** 12 or 13 px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What it stands on: a card of its own, a tint, or nothing. Default `"card"`. */
  surface?: "card" | "muted" | "plain" | undefined;
  labels?: Partial<JsonViewerLabels> | undefined;
}

export type JsonViewerProps = JsonViewerOwnProps &
  Omit<PartProps<"div">, keyof JsonViewerOwnProps | "children">;

const write = (count: number) => count.toLocaleString("en-US");

const defaultLabels: JsonViewerLabels = {
  whole: "everything",
  keys: (count) => `${write(count)} ${count === 1 ? "key" : "keys"}`,
  entries: (count) => `${write(count)} ${count === 1 ? "entry" : "entries"}`,
  object: "object",
  list: "list",
  text: "text",
  number: "number",
  date: "date",
  circular: (place) => `the same as ${place}`,
  characters: (count) => `${write(count)} characters`,
  search: "Search",
  matches: (current, total, isMore) =>
    `${write(current)} of ${isMore ? "more than " : ""}${write(total)}`,
  noMatches: "No matches",
  noMatchesYet: (lines) => `No matches in the first ${write(lines)} lines`,
  previous: "Previous match",
  next: "Next match",
  openAll: "Open all",
  closeAll: "Close all",
  copyAll: "Copy all",
  copyValue: "Copy value",
  copyPath: "Copy path",
  copied: "Copied",
  notCopied: "Not copied",
  invalid: (line, column) => `This is not valid JSON. It breaks at line ${line}, column ${column}.`,
  empty: "Nothing here",
};

const surfaceClasses = {
  card: "rounded-(--glowyx-json-viewer-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border border-border bg-card text-card-foreground",
  muted:
    "rounded-(--glowyx-json-viewer-radius,var(--glowyx-radius-card,--theme(--radius-xl))) bg-muted text-foreground forced-colors:border",
  plain: "text-foreground",
};
const sizeClasses = {
  sm: "text-xs [--glowyx-json-viewer-step:var(--glowyx-json-viewer-indent,0.875rem)]",
  md: "text-[0.8125rem] [--glowyx-json-viewer-step:var(--glowyx-json-viewer-indent,1rem)]",
};
const rowSizes = { sm: "min-h-6 leading-5 py-0.5", md: "min-h-7 leading-5 py-1" };
const estimates = { sm: 24, md: 28 };

const tokens: Readonly<Record<JsonKind, CodeTokenKind>> = {
  object: "punctuation",
  list: "punctuation",
  part: "punctuation",
  text: "string",
  number: "number",
  boolean: "keyword",
  null: "keyword",
  date: "type",
  function: "function",
  circular: "comment",
  other: "type",
};

/** So many lines are all drawn. Of more than that, those near the view are. */
const FEW = 200;
/** Where `Open all` stops: nobody reads more, and a browser would stand still. */
const MOST = 10_000;
/** The search stops after so many matches, and after reading so many lines: a file of some 15 megabytes. */
const MATCHES = 1000;
const READ = 1_000_000;
/** How much of a text is drawn once it is opened. A picture in one would stop the page. */
const LONGEST = 50_000;
/** How much of a broken text is shown on either side of the fault. */
const AROUND = 10_000;

type Content =
  | { state: "ready"; tree: JsonTree }
  | { state: "invalid"; text: string; fault: JsonFault }
  | { state: "empty" };

function read(value: unknown, options: { pageSize: number; sortKeys: boolean }): Content {
  if (typeof value !== "string") return { state: "ready", tree: jsonTree(value, options) };
  if (value.trim() === "") return { state: "empty" };
  const parsed = parseJson(value);
  if ("fault" in parsed) return { state: "invalid", text: value, fault: parsed.fault };
  return { state: "ready", tree: jsonTree(parsed.value, options) };
}

/** The places of all that can be opened, to a depth and up to a number of lines. */
function openable({ root, childrenOf }: JsonTree, depth: number): string[] {
  const places: string[] = [];
  let level: readonly JsonNode[] = [root];
  let lines = 1;
  for (let at = 0; at < depth && level.length > 0 && lines < MOST; at += 1) {
    const next: JsonNode[] = [];
    for (const node of level) {
      if (node.size === 0 || lines >= MOST) continue;
      places.push(node.id);
      const children = childrenOf(node);
      lines += children.length;
      for (const child of children) next.push(child);
    }
    level = next;
  }
  return places;
}

interface Found {
  matches: readonly JsonNode[];
  /** Whether it stopped before the end. */
  isMore: boolean;
}
const nothing: readonly JsonNode[] = [];
const noMatch: Found = { matches: nothing, isMore: false };

const plain = /^[!-~]+$/;

/**
 * Whether a text holds what is searched for, as Search Highlight will mark it. Of plain letters that is
 * simple, and ten times as fast, which counts in a file of some megabytes.
 */
function finder(query: string): (text: string) => boolean {
  const isPlain = plain.test(query);
  const small = query.toLowerCase();
  return (text) =>
    isPlain && plain.test(text)
      ? text.toLowerCase().includes(small)
      : findText(text, [query], { limit: 1 }).length > 0;
}

/** The lines that a search finds, top to bottom, also in what is closed. */
function find({ root, childrenOf }: JsonTree, query: string): Found {
  if (!query) return noMatch;
  const matches: JsonNode[] = [];
  let left = READ;
  const has = finder(query);
  const waiting = [root];
  for (let node = waiting.pop(); node && matches.length <= MATCHES; node = waiting.pop()) {
    if (left === 0) return { matches, isMore: true };
    left -= 1;
    const isValue = node.size === 0 && !["object", "list", "circular"].includes(node.kind);
    if ((!node.isIndex && has(node.name)) || (isValue && has(writtenValue(node))))
      matches.push(node);
    const children = childrenOf(node);
    for (let at = children.length - 1; at >= 0; at -= 1) waiting.push(children[at] as JsonNode);
  }
  // One more than are shown has been looked for, to know whether there are more.
  return { matches: matches.slice(0, MATCHES), isMore: matches.length > MATCHES };
}

/** The places of what a line stands in. */
function above(node: JsonNode | undefined): string[] {
  const places: string[] = [];
  for (let at = node?.parent; at; at = at.parent) places.push(at.id);
  return places;
}

const getId = (node: JsonNode) => node.id;

function isInView(element: Element, scroller: Element | null): boolean {
  const [inner, outer] = [element.getBoundingClientRect(), scroller?.getBoundingClientRect()];
  return Boolean(outer && inner.top >= outer.top && inner.bottom <= outer.bottom);
}

/** Whether somebody has marked text in the element, which a press or Ctrl+C is then about. */
function hasSelection(element: Element | null): boolean {
  const selection = element?.ownerDocument.getSelection();
  return Boolean(selection && !selection.isCollapsed && element?.contains(selection.anchorNode));
}

/**
 * Browses JSON, or any value, as a tree: opens and closes what is in it, finds keys and values, and
 * copies them or the path to them. It isn't an editor.
 */
export const JsonViewer = forwardRef<HTMLDivElement, JsonViewerProps>(function JsonViewer(
  {
    value,
    label,
    defaultOpenDepth = 1,
    expanded: expandedProp,
    onExpandedChange,
    rootName,
    search,
    defaultSearch = "",
    onSearchChange,
    toolbar = false,
    copy: copies = "both",
    maxStringLength = 200,
    pageSize = 100,
    sortKeys = false,
    quotes = true,
    renderValue,
    size = "md",
    surface = "card",
    labels,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const base = useId();
  const content = useMemo(() => read(value, { pageSize, sortKeys }), [value, pageSize, sortKeys]);
  const data = content.state === "ready" ? content.tree : null;

  // ---- The search.
  const [typed, setTyped] = useControllableState<string>({
    name: "search",
    value: search,
    defaultValue: defaultSearch,
    onValueChange: onSearchChange,
  });
  const query = useDebouncedValue(typed.trim(), 150);
  const { matches, isMore } = useMemo(() => (data ? find(data, query) : noMatch), [data, query]);
  const total = matches.length;
  const [step, setStep] = useState(0);
  const at = Math.min(step, Math.max(0, total - 1));
  const current = matches[at];

  // ---- What is open. Until somebody opens or closes something, it goes by the value.
  const [own, setOwn] = useState<readonly string[] | null>(null);
  // A search that is there from the start has its first match open already in the server's HTML.
  const [start] = useState(() => above(current));
  const initial = useMemo(
    () => (data ? [...new Set([...openable(data, defaultOpenDepth), ...start])] : []),
    [data, defaultOpenDepth, start],
  );
  const expanded = expandedProp ?? own ?? initial;
  const change = (places: readonly string[]) => {
    setOwn(places);
    onExpandedChange?.([...places]);
  };

  /** The key as it is written in its line. Only the whole may have none. */
  const nameOf = (node: JsonNode) => (node.parent ? node.name || '""' : (rootName ?? ""));

  const nodes = useMemo(() => (data ? [data.root] : nothing), [data]);
  const [full, setFull] = useState<ReadonlySet<string>>(new Set());
  const isLong = ({ kind, value }: JsonNode) =>
    kind === "text" && (value as string).length > maxStringLength;
  const tree = useTree<JsonNode>({
    nodes,
    getId,
    getChildren: data?.childrenOf ?? (() => nothing),
    getLabel: nameOf,
    expanded,
    onExpandedChange: change,
    onAction(node) {
      if (node.size > 0) tree.toggle(node.id);
      else if (isLong(node)) {
        setFull((places) => {
          const next = new Set(places);
          if (!next.delete(node.id)) next.add(node.id);
          return next;
        });
      }
    },
  });
  const { rows } = tree;

  const scroller = useRef<HTMLDivElement>(null);
  const drawnRows = () => [
    ...(scroller.current?.querySelectorAll<HTMLElement>("[data-tree-row]") ?? []),
  ];
  const isFew = rows.length <= FEW;
  const virtual = useVirtualRows({
    count: rows.length,
    getKey: (index) => (rows[index] as UseTreeRow<JsonNode>).id,
    estimate: estimates[size],
    scroller,
    overscan: isFew ? rows.length : 10,
    initialCount: isFew ? rows.length : 60,
    keep: [rows.findIndex((row) => row.isTabStop)].filter((index) => index >= 0),
  });

  // ---- The way to a match: what is above it opens first, and then it is scrolled to.
  const wanted = useRef<string | null>(null);
  const goTo = useStableCallback((index: number) => {
    const node = matches[index];
    setStep(index);
    if (!node) return;
    const next = new Set([...expanded, ...above(node)]);
    if (next.size > new Set(expanded).size) change([...next]);
    wanted.current = node.id;
  });
  // Each new search begins at its first match, also where the value comes later than the search.
  const hasMatch = total > 0;
  useIsomorphicLayoutEffect(() => {
    if (query && hasMatch) goTo(0);
  }, [query, hasMatch, goTo]);
  useIsomorphicLayoutEffect(() => {
    if (wanted.current === null) return;
    const index = rows.findIndex((row) => row.id === wanted.current);
    if (index < 0) return;
    const line = drawnRows().find((row) => row.dataset.treeRow === wanted.current);
    wanted.current = null;
    // A line that is in view stays where it is. Another comes to the middle, with what is around it.
    if (!line || !isInView(line, scroller.current)) {
      virtual.scrollToIndex(index, { align: "center" });
    }
  });
  const turn = (by: 1 | -1) => total > 0 && goTo((at + by + total) % total);
  const none = isMore ? words.noMatchesYet(READ) : words.noMatches;
  const count = !query ? "" : total > 0 ? words.matches(at + 1, total, isMore) : none;
  /** From the search into the tree: to the match, or to where Tab would go. */
  const enter = () => {
    const drawn = drawnRows();
    const isCurrent = (row: HTMLElement) => query !== "" && row.dataset.treeRow === current?.id;
    (drawn.find(isCurrent) ?? drawn.find((row) => row.tabIndex === 0))?.focus();
  };

  // ---- Copying.
  const { copy } = useCopy();
  const { announce, region } = useAnnounce({ delay: 0 });
  const textOf = (node: JsonNode) =>
    node.size > 0 || node.kind === "object" || node.kind === "list"
      ? jsonText(plainValue(node))
      : writtenValue(node);
  const all = () => (data ? textOf(data.root) : String(value));
  const textToCopy = (node: JsonNode, what: "value" | "path") =>
    what === "path" ? pathOf(node, rootName) : textOf(node);
  const copyFrom = async (node: JsonNode, what: "value" | "path") => {
    announce((await copy(textToCopy(node, what))) ? words.copied : words.notCopied);
  };
  const usual = copies === "path" ? "path" : "value";
  /** The whole has no path until it has a name. */
  const canCopy = (node: JsonNode) =>
    copies !== "none" && (usual === "value" || pathOf(node, rootName) !== "");
  const nodeAt = (target: EventTarget) => {
    const id = (target as Element).closest<HTMLElement>("[data-tree-row]")?.dataset.treeRow;
    return rows.find((row) => row.id === id)?.node;
  };
  const [menuFor, setMenuFor] = useState<JsonNode | undefined>(undefined);
  const [hovered, setHovered] = useState<string | null>(null);

  /** What a value is, which its colour says to the eye. */
  function kindWord({ kind, size: length }: JsonNode): string {
    if (kind === "part") return words.entries(length);
    const isNamed =
      kind === "object" ||
      kind === "list" ||
      kind === "text" ||
      kind === "number" ||
      kind === "date";
    return isNamed ? words[kind] : "";
  }
  /** A line in words, for whoever steps through the matches without seeing them. */
  function describe(node: JsonNode): string {
    const { kind, size: length } = node;
    const text =
      kind === "object"
        ? words.keys(length)
        : kind === "list"
          ? words.entries(length)
          : kind === "circular"
            ? words.circular(placeName(node.value as string))
            : writtenValue(node).slice(0, 300);
    return [nameOf(node), text].filter(Boolean).join(", ");
  }
  const placeName = (place: string) => (place === WHOLE ? (rootName ?? words.whole) : place);

  /** The text with what is searched for marked in it, and cut around the first mark. */
  const marked = (text: string, excerpt?: number) =>
    query || excerpt !== undefined ? (
      <SearchHighlight query={[query]} excerpt={excerpt}>
        {text}
      </SearchHighlight>
    ) : (
      text
    );

  function draw(node: JsonNode): ReactNode {
    const { kind, size: length } = node;
    if (kind === "part") return null;
    const drawn = renderValue?.(plainValue(node), node.id);
    if (drawn !== undefined) return drawn;
    if (kind === "object") return length > 0 ? `{ ${words.keys(length)} }` : "{}";
    if (kind === "list") return length > 0 ? `[ ${write(length)} ]` : "[]";
    if (kind === "circular") return words.circular(placeName(node.value as string));
    const text = writtenValue(node);
    if (kind !== "text") return marked(text);
    const isOpen = full.has(node.id);
    const isCut = isLong(node) && !(isOpen && text.length <= LONGEST);
    const most = isOpen ? LONGEST : maxStringLength;
    const quote = quotes ? '"' : "";
    // Escaped as in the file, or a text of several lines would look like several.
    // Of one that is cut the start will do, unless a match far behind it is to be shown.
    const part = isCut && !query ? text.slice(0, most + 100) : text;
    const shown = quotes ? JSON.stringify(part).slice(1, -1) : part;
    return (
      <>
        {quote}
        {marked(shown, isCut ? most : undefined)}
        {quote}
        {isCut && (
          <span
            data-slot="json-viewer-length"
            className="text-muted-foreground"
            suppressHydrationWarning
          >
            {"  "}
            {words.characters(text.length)}
          </span>
        )}
      </>
    );
  }

  function drawRow(row: UseTreeRow<JsonNode>, item: (typeof virtual.items)[number]) {
    const { node, id, level, hasChildren } = row;
    const press = tree.rowProps(row);
    const own = {
      ...press,
      // Not the button at its end.
      "aria-labelledby": `${base}-${item.index}`,
      onClick(event: ReactMouseEvent<HTMLElement>) {
        // Whoever has just marked text with the mouse didn't mean to open anything.
        if (event.detail === 0 || !hasSelection(scroller.current)) press.onClick(event);
      },
      onPointerEnter(event: ReactPointerEvent<HTMLElement>) {
        if (event.pointerType === "mouse") setHovered(id);
      },
    };
    const isActive = hasChildren || isLong(node);
    const hasButton = canCopy(node) && (hovered === id || row.isTabStop);
    const name = nameOf(node);
    const word = kindWord(node);
    return (
      <div
        key={item.key}
        ref={item.measure}
        {...own}
        data-slot="json-viewer-row"
        data-current={query && node === current ? "" : undefined}
        className={cn(
          "group/row relative flex rounded-(--glowyx-radius-field,--theme(--radius-md)) [padding-inline-start:min(var(--glowyx-json-viewer-start),40%)] hover:bg-foreground/4 focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:py-2",
          // A hairline for each level that it stands in, under the arrow of that level.
          "before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:w-[min(var(--glowyx-json-viewer-start),40%)] before:bg-[repeating-linear-gradient(to_right,transparent_0_calc(var(--glowyx-json-viewer-step)/2-1px),--theme(--color-border)_calc(var(--glowyx-json-viewer-step)/2-1px)_calc(var(--glowyx-json-viewer-step)/2),transparent_calc(var(--glowyx-json-viewer-step)/2)_var(--glowyx-json-viewer-step))]",
          "data-current:bg-primary/10 forced-colors:data-current:outline-2 forced-colors:data-current:outline-[Highlight] forced-colors:data-current:-outline-offset-2",
          isActive && "cursor-(--glowyx-cursor-action,pointer)",
          copies !== "none" && "pe-8",
          rowSizes[size],
        )}
        style={
          {
            "--glowyx-json-viewer-start": `calc(${level - 1} * var(--glowyx-json-viewer-step))`,
            marginTop: item.gap || undefined,
          } as CSSProperties
        }
      >
        <span
          {...tree.toggleProps(row)}
          data-slot="json-viewer-toggle"
          className="flex h-5 w-(--glowyx-json-viewer-step) shrink-0 items-center justify-center text-muted-foreground"
        >
          {hasChildren && (
            <ChevronRightIcon
              data-slot="json-viewer-arrow"
              className="size-3.5 transition-transform duration-150 group-data-open/row:rotate-90 motion-reduce:transition-none"
            />
          )}
        </span>
        <span
          id={`${base}-${item.index}`}
          data-slot="json-viewer-line"
          className="wrap-anywhere min-w-0 whitespace-pre-wrap ps-1"
        >
          {name && (
            <>
              <span
                data-slot="json-viewer-name"
                // By itself, or signs that turn the direction in a key would turn the value after it.
                className={cn(
                  "[unicode-bidi:isolate]",
                  node.isIndex ? "text-muted-foreground" : "font-medium",
                )}
              >
                {node.isIndex || !node.name ? name : marked(name)}
              </span>
              {node.kind !== "part" && <span className={codeTokenClasses.punctuation}>: </span>}
            </>
          )}
          <span
            data-slot="json-viewer-value"
            className={cn("[unicode-bidi:isolate]", codeTokenClasses[tokens[node.kind]])}
            // How many it holds: a server of another age may write that number with other signs.
            suppressHydrationWarning={node.kind === "object" || node.kind === "list"}
          >
            {draw(node)}
          </span>
          {word && (
            // Left out of what people mark and copy.
            <span
              data-slot="json-viewer-kind"
              className="sr-only select-none"
              suppressHydrationWarning
            >
              , {word}
            </span>
          )}
        </span>
        {hasButton && (
          <CopyButton
            value={() => textToCopy(node, usual)}
            label={usual === "path" ? words.copyPath : words.copyValue}
            copiedLabel={words.copied}
            errorLabel={words.notCopied}
            size="xs"
            // The tree has one stop for Tab. From a row Ctrl+C does the same.
            tabIndex={-1}
            tooltipSide="left"
            className="absolute end-1 top-0.5"
          />
        )}
      </div>
    );
  }

  const treeProps = {
    ...tree.treeProps,
    "aria-label": label,
    onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
      const isCopy = (event.ctrlKey || event.metaKey) && letterOf(event) === "c";
      const isRow = (event.target as HTMLElement).dataset?.treeRow !== undefined;
      const node = isRow ? nodeAt(event.target) : undefined;
      if (!isCopy || !node || !canCopy(node) || event.shiftKey || event.altKey) {
        tree.treeProps.onKeyDown(event);
      } else if (!hasSelection(scroller.current)) {
        event.preventDefault();
        copyFrom(node, usual);
      }
    },
  };

  const menuPath = menuFor && pathOf(menuFor, rootName);
  const body =
    content.state === "invalid" ? (
      <Fault {...content} label={label} words={words} />
    ) : content.state === "empty" ? (
      <p data-slot="json-viewer-empty" className="p-4 font-sans text-muted-foreground text-sm">
        {words.empty}
      </p>
    ) : (
      <ContextMenu disabled={copies === "none"}>
        <ContextMenuTrigger
          ref={scroller}
          // Code runs from left to right in every language.
          dir="ltr"
          data-slot="json-viewer-scroller"
          className="min-h-0 flex-1 overflow-auto overscroll-contain p-2 font-mono"
          onContextMenu={(event) => {
            const node = nodeAt(event.target);
            if (node && canCopy(node) && !hasSelection(scroller.current)) setMenuFor(node);
            else {
              // For marked text, and beside the lines, the browser's own menu is the better one. A
              // listener on the document would keep that away too.
              event.preventBaseUIHandler();
              event.nativeEvent.stopImmediatePropagation();
            }
          }}
          onTouchStart={(event) => {
            // A finger that stays opens the menu without the event above.
            const node = nodeAt(event.target);
            if (node && canCopy(node)) setMenuFor(node);
            else event.preventBaseUIHandler();
          }}
          onPointerLeave={() => setHovered(null)}
        >
          <div
            {...treeProps}
            data-slot="json-viewer-tree"
            style={{ paddingTop: virtual.before, paddingBottom: virtual.after }}
          >
            {virtual.items.map((item) => drawRow(rows[item.index] as UseTreeRow<JsonNode>, item))}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          {menuFor && copies !== "path" && (
            <MenuItem onClick={() => copyFrom(menuFor, "value")}>{words.copyValue}</MenuItem>
          )}
          {menuFor && copies !== "value" && menuPath && (
            <MenuItem onClick={() => copyFrom(menuFor, "path")}>{words.copyPath}</MenuItem>
          )}
        </ContextMenuContent>
      </ContextMenu>
    );

  return usePart(
    "div",
    "json-viewer",
    cn(
      "flex max-h-(--glowyx-json-viewer-max-height,--spacing(128)) min-w-0 flex-col overflow-hidden",
      surfaceClasses[surface],
      sizeClasses[size],
    ),
    {
      ...props,
      children: (
        <>
          {toolbar && content.state !== "empty" && (
            <div
              data-slot="json-viewer-toolbar"
              className="@container shrink-0 border-border border-b font-sans"
            >
              <div data-slot="json-viewer-tools" className="flex flex-wrap items-center gap-1 p-2">
                {data && (
                  <>
                    <SearchField
                      size="sm"
                      aria-label={words.search}
                      placeholder={words.search}
                      value={typed}
                      onValueChange={(text) => setTyped(text)}
                      // Whoever can't see the marked line hears which one it is.
                      resultText={current ? `${count}: ${describe(current)}` : count}
                      onKeyDown={(event) => {
                        if (event.nativeEvent.isComposing) return;
                        if (event.key === "Enter") turn(event.shiftKey ? -1 : 1);
                        else if (event.key === "ArrowDown") enter();
                        else return;
                        event.preventDefault();
                      }}
                      className="@md:flex-1 @md:basis-32 basis-full"
                    />
                    <div data-slot="json-viewer-steps" className="flex items-center">
                      {query && (
                        <span
                          data-slot="json-viewer-count"
                          className="whitespace-nowrap px-1 text-muted-foreground text-xs tabular-nums"
                          suppressHydrationWarning
                        >
                          {count}
                        </span>
                      )}
                      <IconButton
                        label={words.previous}
                        variant="ghost"
                        size="sm"
                        disabled={total === 0}
                        onClick={() => turn(-1)}
                      >
                        <ChevronUpIcon />
                      </IconButton>
                      <IconButton
                        label={words.next}
                        variant="ghost"
                        size="sm"
                        disabled={total === 0}
                        onClick={() => turn(1)}
                      >
                        <ChevronDownIcon />
                      </IconButton>
                    </div>
                  </>
                )}
                <div data-slot="json-viewer-whole" className="ms-auto flex items-center">
                  {data && (
                    <>
                      <IconButton
                        label={words.openAll}
                        variant="ghost"
                        size="sm"
                        onClick={() => change(openable(data, Number.POSITIVE_INFINITY))}
                      >
                        <ChevronsUpDownIcon />
                      </IconButton>
                      <IconButton
                        label={words.closeAll}
                        variant="ghost"
                        size="sm"
                        onClick={() => change([WHOLE])}
                      >
                        <ChevronsDownUpIcon />
                      </IconButton>
                    </>
                  )}
                  <CopyButton
                    value={all}
                    label={words.copyAll}
                    copiedLabel={words.copied}
                    errorLabel={words.notCopied}
                    size="sm"
                  />
                </div>
              </div>
            </div>
          )}
          {body}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-surface": surface, "data-size": size, "data-state": content.state },
  );
});

interface FaultProps {
  text: string;
  fault: JsonFault;
  label: string;
  words: JsonViewerLabels;
}

/** A text that is no JSON, as it is, with a mark where it breaks. */
function Fault({ text, fault, label, words }: FaultProps) {
  const { offset, line, column } = fault;
  const box = useRef<HTMLPreElement>(null);
  const mark = useRef<HTMLElement>(null);
  useIsomorphicLayoutEffect(() => {
    const [outer, inner] = [box.current, mark.current];
    if (outer && inner) outer.scrollTop = inner.offsetTop - outer.clientHeight / 2;
  }, [offset, text]);

  // The keyboard has to get into what scrolls.
  const scrolls = { tabIndex: 0, role: "region", "aria-label": label };
  const from = Math.max(0, offset - AROUND);
  const sign = /^[^\n\r]/u.exec(text.slice(offset, offset + 2))?.[0] ?? "";
  const rest = text.slice(offset + sign.length, offset + AROUND);
  return (
    <>
      <InlineMessage
        tone="error"
        data-slot="json-viewer-fault"
        className="border-border border-b px-3 py-2 font-sans"
      >
        {words.invalid(line, column)}
      </InlineMessage>
      <pre
        ref={box}
        dir="ltr"
        {...scrolls}
        data-slot="json-viewer-text"
        className="wrap-anywhere relative m-0 min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-3 font-mono leading-5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
      >
        {from > 0 && "\u2026"}
        {text.slice(from, offset)}
        <mark
          ref={mark}
          data-slot="json-viewer-break"
          className="rounded-[2px] bg-destructive text-destructive-foreground [print-color-adjust:exact]"
        >
          {/* Where nothing stands, at the end or at a line's, there has to be something to see. */}
          {sign.trim() ? sign : "\u00a0"}
        </mark>
        {rest}
        {offset + AROUND < text.length && "\u2026"}
      </pre>
    </>
  );
}
