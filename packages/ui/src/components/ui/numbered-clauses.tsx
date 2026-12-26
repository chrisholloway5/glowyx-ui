"use client";

import { cn } from "cn";
import {
  Children,
  cloneElement,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type JSX,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
} from "react";
import {
  DocumentOrder,
  type OrderedItem,
  useDocumentOrder,
  useOrderLookup,
} from "../../hooks/use-document-order.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Link, type LinkProps } from "./link.js";

type Scheme = "legal" | "decimal" | "articles";
/** The place of a clause, from the outside in: the second part of the fourth is `[4, 2]`. */
type Path = readonly number[];

export interface ClausesOwnProps {
  /**
   * How the numbers are written. `legal`: 1, 1.1, (a), (i). `decimal`: 1, 1.1, 1.1.1. `articles`: Article 1,
   * 1., (a). Or a function of your own: it gets the place, such as `[4, 2]`, and `inFull` where the number
   * stands in a reference and not beside its clause. Default `"legal"`.
   */
  scheme?: Scheme | ((path: readonly number[], inFull: boolean) => string) | undefined;
  /** The number of the first clause. Default `1`. */
  start?: number | undefined;
  /** The level of the titles of the first clauses; those inside them are one below. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Makes the number of each clause that has an `id` a link to it. Default `true`. */
  anchors?: boolean | undefined;
  /** What stands in the place of a clause that was taken out. Default `"Removed"`. */
  removedLabel?: string | undefined;
  /** The word before the number, with `scheme="articles"`. Default `"Article"`. */
  articleLabel?: string | undefined;
}
export type ClausesProps = ClausesOwnProps & Omit<PartProps<"ol">, "start">;

export interface ClauseOwnProps {
  /** A few words that say what it is about: a heading. */
  title?: ReactNode | undefined;
  /** Its address on the page, by which a `ClauseRef` finds it. Keep it when the number changes. */
  id?: string | undefined;
  /** Its number, where it isn't the next one. Those after it go on from there. */
  value?: number | undefined;
  /** Says that it was taken out, and keeps its number, so that all others keep theirs. Default `false`. */
  removed?: boolean | undefined;
}
export type ClauseProps = ClauseOwnProps & Omit<PartProps<"li">, keyof ClauseOwnProps>;

export interface ClauseRefOwnProps {
  /** The `id` of the clause. */
  to: string;
  /**
   * The words before the number, which belong to the link: `clause` gives "clause 2.1". Or a function that
   * gets the number, for a language that puts it elsewhere. Default: the number alone.
   */
  children?: (ReactNode | ((number: string) => ReactNode)) | undefined;
}
export type ClauseRefProps = ClauseRefOwnProps & Omit<LinkProps, "href" | "children">;

/* ------------------------------------------------------------------ Numbers */

const KIND = "clause";

/** What a clause tells of itself, to work the numbers out from. */
interface Fact {
  id: string;
  parent: string | null;
  value: number | undefined;
}

const letters = (n: number): string =>
  n < 1
    ? String(n)
    : (n > 26 ? letters(Math.floor((n - 1) / 26)) : "") +
      "abcdefghijklmnopqrstuvwxyz"[(n - 1) % 26];

const romans = [
  [1000, "m"],
  [900, "cm"],
  [500, "d"],
  [400, "cd"],
  [100, "c"],
  [90, "xc"],
  [50, "l"],
  [40, "xl"],
  [10, "x"],
  [9, "ix"],
  [5, "v"],
  [4, "iv"],
  [1, "i"],
] as const;
function roman(n: number): string {
  let rest = n;
  let text = "";
  for (const [worth, sign] of romans) for (; rest >= worth; rest -= worth) text += sign;
  return text || String(n);
}

/** (a), then (i), then (A): what lawyers write below the numbers. */
const inner = (n: number, depth: number) =>
  `(${depth === 0 ? letters(n) : depth === 1 ? roman(n) : depth === 2 ? letters(n).toUpperCase() : n})`;

interface Wording {
  scheme: NonNullable<ClausesOwnProps["scheme"]>;
  articleLabel: string;
}

/** What stands beside the clause. */
function markOf(path: Path, { scheme, articleLabel }: Wording): string {
  if (typeof scheme === "function") return scheme(path, false);
  const last = path.at(-1) ?? 0;
  if (scheme === "decimal") return path.join(".");
  if (scheme === "legal") return path.length < 3 ? path.join(".") : inner(last, path.length - 3);
  if (path.length === 1) return `${articleLabel}\u00a0${last}`;
  return path.length === 2 ? `${last}.` : inner(last, path.length - 3);
}

/** What others call it by, with all that it stands in: "2.1(a)". */
function nameOf(path: Path, wording: Wording): string {
  const { scheme } = wording;
  if (typeof scheme === "function") return scheme(path, true);
  if (scheme === "decimal") return markOf(path, wording);
  const outer = scheme === "legal" ? path.slice(0, 2).join(".") : markOf(path.slice(0, 1), wording);
  const rest = path.slice(scheme === "legal" ? 2 : 1);
  if (scheme === "legal") return outer + rest.map(inner).join("");
  return outer + rest.map((n, depth) => (depth === 0 ? `(${n})` : inner(n, depth - 1))).join("");
}

/** The place of each clause, by its id, and the last number in each clause that has some in it. */
interface Reckoning {
  start: number;
  last: Map<string | null, number>;
  paths: Map<string, Path>;
}
const reckonFrom = (start: number): Reckoning => ({
  start,
  last: new Map([[null, start - 1]]),
  paths: new Map(),
});
/** Goes on with more clauses. A clause stands after the one it is in. */
function reckon({ last, paths }: Reckoning, facts: Iterable<Fact>): ReadonlyMap<string, Path> {
  for (const { id, parent, value } of facts) {
    const own = value ?? (last.get(parent) ?? 0) + 1;
    last.set(parent, own);
    paths.set(id, [...((parent && paths.get(parent)) || []), own]);
  }
  return paths;
}

/**
 * The clauses that are written in the text itself, before any of them is drawn. So a server knows the number
 * of one that comes later. One inside another component is found once it is in the page.
 */
function written(
  given: ReactNode,
  parent: string | null = null,
  facts: Fact[] = [],
): readonly Fact[] {
  if (Array.isArray(given)) {
    for (const each of given) written(each, parent, facts);
    return facts;
  }
  const node = unwrapElement(given);
  if (!isValidElement<ClauseOwnProps & { children?: ReactNode }>(node)) return facts;
  const isClause = typeOf(node) === Clause;
  const { id = `unnamed ${facts.length}`, value, removed, children } = node.props;
  if (isClause) facts.push({ id, parent, value });
  return isClause && removed ? facts : written(children, isClause ? id : parent, facts);
}

/* ----------------------------------------------------------------- Contexts */

interface Terms extends Wording {
  start: number;
  headingLevel: number;
  size: "sm" | "md";
  anchors: boolean;
  removedLabel: string;
  /** The places as they are written, for a server and the first render. */
  written: ReadonlyMap<string, Path>;
}
const TermsContext = createContext<Terms | null>(null);
/** The clause around this one. */
const ParentContext = createContext<{ id: string; level: number } | null>(null);
/** Whether the element around it is the list. */
const ListedContext = createContext(false);

function useTerms(part: string): Terms {
  const terms = useContext(TermsContext);
  if (!terms) throw new Error(`Glowyx UI: ${part} has no <Clauses> around it.`);
  return terms;
}

type Counted = OrderedItem<Omit<Fact, "id">>;
/**
 * All clauses share one reckoning, kept by the first of them: an order that has changed has new items. A
 * server asks at each clause, when one more has come, and goes on from the last that it has reckoned with.
 */
const reckoned = new WeakMap<Counted, Reckoning & { count: number; latest: Counted | undefined }>();
function usePaths(start: number): ReadonlyMap<string, Path> {
  const { items } = useOrderLookup<Omit<Fact, "id">>(KIND);
  const [first] = items;
  if (!first) return new Map();
  let known = reckoned.get(first);
  // The latest is where it was, and so are all before it.
  if (known?.start !== start || items[known.count - 1] !== known.latest) {
    known = { ...reckonFrom(start), count: 0, latest: undefined };
    reckoned.set(first, known);
  }
  const added = items.slice(known.count).map(({ id, data }) => ({
    id,
    parent: data?.parent ?? null,
    value: data?.value,
  }));
  known.count = items.length;
  known.latest = items.at(-1);
  return reckon(known, added);
}

/* ------------------------------------------------------------------ Layout */

/** The clauses that stand next to each other are one list, and what is between them stands beside it. */
interface Group {
  key: string;
  clauses: boolean;
  nodes: ReactNode[];
}
/** The children one by one, with those of a fragment, which stands for nothing in the page. */
const partsOf = (children: ReactNode, key = ""): ReactNode[] =>
  Children.toArray(children).flatMap((node) => {
    if (!isValidElement<{ children?: ReactNode }>(node)) return [node];
    const own = `${key}${node.key}`;
    if (node.type === Fragment) return partsOf(node.props.children, own);
    return [key ? cloneElement(node, { key: own }) : node];
  });
function groupsOf(children: ReactNode): Group[] {
  const groups: Group[] = [];
  for (const node of partsOf(children)) {
    const clauses = isValidElement(node) && typeOf(node) === Clause;
    const last = groups.at(-1);
    // The space between two of them, as a formatter leaves it.
    if (typeof node === "string" && node.trim() === "" && last?.clauses !== false) continue;
    if (last?.clauses === clauses) last.nodes.push(node);
    else groups.push({ key: `group ${groups.length}`, clauses, nodes: [node] });
  }
  return groups;
}

const listClasses = "m-0 flex min-w-0 list-none flex-col p-0";
const gaps = {
  md: { 1: "gap-y-10", 2: "gap-y-4", 3: "gap-y-2.5" },
  sm: { 1: "gap-y-7", 2: "gap-y-2.5", 3: "gap-y-1.5" },
} as const;
/** A first title stands out, those in it are the first words of their clause. */
const titleClasses = (level: number, size: "sm" | "md") =>
  level === 1
    ? cn(
        "[font-family:var(--glowyx-font-heading,var(--font-heading,inherit))]",
        textClasses({ size: size === "md" ? "title-md" : "title-sm" }),
      )
    : textClasses({ size: size === "md" ? "body" : "body-sm", weight: "semibold" });
const gapOf = (size: "sm" | "md", level: number) => gaps[size][level < 2 ? 1 : level < 3 ? 2 : 3];

function List({ className, children }: { className: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
    <ol role="list" data-slot="clause-list" className={cn(listClasses, className)}>
      {children}
    </ol>
  );
}

function Body({ children, level, wide }: { children: ReactNode; level: number; wide: boolean }) {
  const { size, scheme } = useTerms("Clause");
  // The second level has its numbers right below those of the first: indented, a page of terms would have a third of
  // its lines beside an empty column. From the third on each stands below the words that it belongs to.
  const flush = level === 1 || scheme === "decimal";
  return groupsOf(children).map(({ key, clauses, nodes }) =>
    clauses ? (
      <ListedContext.Provider key={key} value={true}>
        <List
          className={cn(
            gapOf(size, level + 1),
            flush ? "col-span-2" : "col-start-2",
            level > 3 && "max-sm:col-span-2 max-sm:col-start-1",
          )}
        >
          {nodes}
        </List>
      </ListedContext.Provider>
    ) : (
      <div
        key={key}
        data-slot="clause-text"
        className={cn(
          "min-w-0 text-pretty [:where(&)>p:not(:first-child)]:mt-3",
          wide ? "col-span-2" : "col-start-2",
        )}
      >
        {nodes}
      </div>
    ),
  );
}

/* ------------------------------------------------------------------- Parts */

/**
 * A text in numbered clauses, such as terms or a contract. The numbers are worked out from what stands in
 * what, on a server as well, and are text: they can be copied, searched and read aloud.
 */
export const Clauses = forwardRef<HTMLElement, ClausesProps>(function Clauses(
  {
    scheme = "legal",
    start = 1,
    headingLevel = 3,
    size = "md",
    anchors = true,
    removedLabel = "Removed",
    articleLabel = "Article",
    children,
    ...props
  },
  ref,
) {
  const planned = useMemo(() => reckon(reckonFrom(start), written(children)), [children, start]);
  const terms = useMemo<Terms>(
    () => ({
      scheme,
      start,
      headingLevel,
      size,
      anchors,
      removedLabel,
      articleLabel,
      written: planned,
    }),
    [scheme, start, headingLevel, size, anchors, removedLabel, articleLabel, planned],
  );
  const list = usePart(
    "ol",
    "clauses",
    cn(
      "wrap-break-word text-foreground tabular-nums",
      listClasses,
      gapOf(size, 1),
      textClasses({ size: size === "md" ? "body" : "body-sm" }),
      size === "md"
        ? "[--glowyx-clauses-column:calc(var(--glowyx-numbered-clauses-column,3.25rem)*0.77)] sm:[--glowyx-clauses-column:var(--glowyx-numbered-clauses-column,3.25rem)]"
        : "[--glowyx-clauses-column:calc(var(--glowyx-numbered-clauses-column,3.25rem)*0.7)] sm:[--glowyx-clauses-column:calc(var(--glowyx-numbered-clauses-column,3.25rem)*0.85)]",
    ),
    { ...props, children },
    ref,
    { role: "list", "data-size": size, "data-scheme": typeof scheme === "string" ? scheme : "own" },
  );
  return (
    <DocumentOrder kinds={[KIND]}>
      <TermsContext.Provider value={terms}>
        <ParentContext.Provider value={null}>
          <ListedContext.Provider value={true}>{list}</ListedContext.Provider>
        </ParentContext.Provider>
      </TermsContext.Provider>
    </DocumentOrder>
  );
});

/** One clause, with its number. Clauses in it are its parts, as deep as you need. */
export const Clause = forwardRef<HTMLElement, ClauseProps>(function Clause(
  { title, id: ownId, value, removed = false, children, ...props },
  ref,
) {
  const terms = useTerms("Clause");
  const parent = useContext(ParentContext);
  const listed = useContext(ListedContext);
  const level = (parent?.level ?? 0) + 1;
  const { ref: place, id } = useDocumentOrder<Omit<Fact, "id">>({
    kind: KIND,
    id: ownId,
    data: { parent: parent?.id ?? null, value },
  });
  const path = usePaths(terms.start).get(id);
  const itself = useMemo(() => ({ id, level }), [id, level]);
  const { size, scheme } = terms;

  const wide = scheme === "articles" && level === 1;
  // By itself: in a text from right to left the signs of "2.1(a)" would change places.
  const number = path && <bdi>{markOf(path, terms)}</bdi>;
  const Title = `h${Math.min(terms.headingLevel + level - 1, 6)}` as keyof JSX.IntrinsicElements &
    "h3";
  const titled = title !== undefined && title !== null && title !== false && !removed;
  // Chromium parts the rows of a grid on paper even where they are to stay together, and a title would stand alone at
  // the foot of a page. As blocks they keep together, with the number beside them.
  const onPaper = level === 1 && titled && !wide;
  const markClasses = cn(
    onPaper && "print:absolute print:start-0 print:top-0",
    "col-start-1 row-start-1 justify-self-start whitespace-nowrap",
    // On the first line of a title, whose letters are larger.
    titled && !wide && titleClasses(level, size),
    wide && [
      textClasses({ size: "label" }),
      "col-span-2",
      titled && (size === "md" ? "-mb-3" : "-mb-1.5"),
    ],
    "font-normal text-muted-foreground",
  );
  const item = usePart(
    "li",
    "clause",
    cn(
      "relative grid min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1.5rem)] grid-cols-[minmax(var(--glowyx-clauses-column),max-content)_minmax(0,1fr)] gap-x-1 self-stretch",
      level === 1
        ? size === "md"
          ? "gap-y-4"
          : "gap-y-2.5"
        : size === "md"
          ? "gap-y-2.5"
          : "gap-y-1.5",
      level > 2 && "[--glowyx-clauses-column:var(--glowyx-numbered-clauses-inner,2rem)]",
      // Where a link has led to.
      "before:pointer-events-none before:absolute before:inset-y-0 before:-start-3 before:w-0.5 before:rounded-full target:before:bg-primary forced-colors:target:before:bg-[Highlight]",
      level > 1 && "print:break-inside-avoid-page",
      onPaper && [
        "print:block print:*:data-[slot=clause-text]:ps-(--glowyx-clauses-indent) print:[--glowyx-clauses-indent:calc(var(--glowyx-clauses-column)+0.25rem)]",
        size === "md" ? "print:[&>:nth-child(n+3)]:mt-4" : "print:[&>:nth-child(n+3)]:mt-2.5",
      ],
    ),
    {
      ...props,
      children: (
        <ParentContext.Provider value={itself}>
          <ListedContext.Provider value={false}>
            {terms.anchors && ownId ? (
              <Link
                href={`#${encodeURIComponent(ownId)}`}
                variant="quiet"
                tone="muted"
                data-slot="clause-number"
                className={markClasses}
              >
                {number}
              </Link>
            ) : (
              <span data-slot="clause-number" className={markClasses}>
                {number}
              </span>
            )}{" "}
            {removed ? (
              <p data-slot="clause-text" className="col-start-2 text-muted-foreground italic">
                {terms.removedLabel}
              </p>
            ) : (
              <>
                {titled && (
                  <Title
                    data-slot="clause-title"
                    className={cn(
                      "m-0 min-w-0 text-pretty print:break-after-avoid-page",
                      wide ? "col-span-2" : "col-start-2",
                      onPaper && "print:ps-(--glowyx-clauses-indent)",
                      titleClasses(level, size),
                    )}
                  >
                    {title}
                  </Title>
                )}
                <Body level={level} wide={wide}>
                  {children}
                </Body>
              </>
            )}
          </ListedContext.Provider>
        </ParentContext.Provider>
      ),
    },
    useMergedRefs(ref, place),
    {
      id: ownId,
      "data-level": level,
      "data-removed": removed ? "" : undefined,
    },
  );
  // In a component of one's own it isn't seen from outside. A list of one is right there, and its number too.
  return listed ? item : <List className="col-span-full">{item}</List>;
});

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const missed = new Set<string>();
function warnOfNoClause(id: string) {
  if (missed.has(id)) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  missed.add(id);
  console.warn(`ClauseRef: no Clause has the id "${id}", so "[${id}]" stands in the text.`);
}

/** Leads to a clause and says its number, which stays right when clauses come or go. */
export const ClauseRef = forwardRef<HTMLElement, ClauseRefProps>(function ClauseRef(
  { to, children, ...props },
  ref,
) {
  const terms = useTerms("ClauseRef");
  const path = usePaths(terms.start).get(to) ?? terms.written.get(to);
  useEffect(() => {
    // One that has just come is known a moment later.
    if (path) return;
    const later = setTimeout(warnOfNoClause, 100, to);
    return () => clearTimeout(later);
  }, [path, to]);

  if (!path) return <span data-slot="clause-ref">[{to}]</span>;
  const number = nameOf(path, terms);
  return (
    <Link ref={ref} {...props} href={`#${encodeURIComponent(to)}`} data-slot="clause-ref">
      {typeof children === "function" ? (
        children(number)
      ) : (
        <>
          {children}
          {children !== undefined && children !== null && "\u00a0"}
          <bdi>{number}</bdi>
        </>
      )}
    </Link>
  );
});
