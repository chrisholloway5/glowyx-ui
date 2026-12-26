import type { RunStatus } from "./run-status.js";

/** One step of a request or a run, as a log or a stream gives it. */
export interface TraceSpan {
  id: string;
  /** The id of the step that started it. Without one it stands at the top. */
  parentId?: string | null | undefined;
  name: string;
  /** In milliseconds from any zero that all spans share, such as `Date.now()`. */
  start: number;
  /** On the same scale. Without one, the step still runs. */
  end?: number | null | undefined;
  /** The kind of work, such as "model", "tool" or "database". */
  group?: string | undefined;
  status?: RunStatus | undefined;
  tokens?: number | null | undefined;
  /** A number, or a decimal as text. */
  cost?: number | string | null | undefined;
  /** What else is known about it. */
  attributes?: Readonly<Record<string, unknown>> | undefined;
  note?: string | undefined;
}

/**
 * What had to be put right to draw a span:
 * - `orphan`: its parent isn't in the list, or not yet, so it stands at the top;
 * - `cycle`: its parents lead back to itself, so it stands at the top;
 * - `shifted`: it, or a span above it, said that it started before its parent, as happens between
 *   machines whose clocks differ. It was moved later; `span.start` is still what it said;
 * - `unfinished`: it has no end but a span above it has, so it ends there.
 */
export type TraceFlag = "orphan" | "cycle" | "shifted" | "unfinished";

/** A span in its place. All times are milliseconds. */
export interface TraceNode<T extends TraceSpan = TraceSpan> {
  readonly id: string;
  /** The span as it was given. */
  readonly span: T;
  /** The node it stands below, which isn't there for an orphan or where a loop was cut. */
  readonly parent: TraceNode<T> | null;
  /** In the order of their start. */
  readonly children: readonly TraceNode<T>[];
  /** 0 at the top. */
  readonly depth: number;
  /** From the start of the trace to its own. */
  readonly offset: number;
  /** Until its end, or until now while it runs. Never below 0. */
  readonly length: number;
  /** Its length without the time in which at least one of its children ran. */
  readonly ownTime: number;
  /** How many spans below it, at any depth, have the status `error`. */
  readonly errors: number;
  readonly flags: readonly TraceFlag[];
}

/** A stretch of a trace, in milliseconds from its start. */
export interface TraceGap {
  readonly offset: number;
  readonly length: number;
}

export interface TraceTree<T extends TraceSpan = TraceSpan> {
  /** In the order of their start. */
  readonly roots: readonly TraceNode<T>[];
  readonly byId: ReadonlyMap<string, TraceNode<T>>;
  /** Where the first span starts, on the scale of the spans. 0 without spans. */
  readonly start: number;
  /** Where the last span ends, on the same scale. */
  readonly end: number;
  /**
   * The stretches in which nothing ran but spans that have children of their own, which may only
   * have waited. A step with the status `waiting` doesn't count as running either.
   */
  readonly gaps: readonly TraceGap[];
  /**
   * The ids of the spans that decided how long it all took, parents first: to make the trace
   * shorter, shorten one of these. What ran beside them and was done earlier isn't in it.
   */
  readonly path: readonly string[];
}

export interface TraceOptions {
  /**
   * What time it is, on the scale of the spans: how far the open ones reach. Default: the last time
   * that any span names, so that a server and a browser draw the same.
   */
  now?: number | undefined;
}

interface Draft<T extends TraceSpan> {
  id: string;
  span: T;
  parent: Draft<T> | null;
  children: Draft<T>[];
  depth: number;
  offset: number;
  length: number;
  ownTime: number;
  errors: number;
  flags: TraceFlag[];
}

/** Where a span stands on the scale of the spans while the tree is built. */
interface Times {
  start: number;
  end: number;
  /** How much later it was put than it said. */
  shift: number;
  /** Whether its end is known, its own or that of a span above it. */
  ended: boolean;
}

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * Turns the spans of a trace, in any order, into a tree. Of two spans with one id the later one
 * counts, as streams send a span again when it changes. The spans aren't changed. Built without
 * recursion, so that a deep trace doesn't overflow the stack.
 *
 * The three steps that took the most time themselves:
 *
 *     const { byId } = buildTrace(spans);
 *     [...byId.values()].sort((a, b) => b.ownTime - a.ownTime).slice(0, 3);
 */
export function buildTrace<T extends TraceSpan>(
  spans: readonly T[],
  { now }: TraceOptions = {},
): TraceTree<T> {
  const byId = new Map<string, Draft<T>>();
  for (const span of spans) {
    byId.set(span.id, {
      id: span.id,
      span,
      parent: null,
      children: [],
      depth: 0,
      offset: 0,
      length: 0,
      ownTime: 0,
      errors: 0,
      flags: [],
    });
  }
  const roots = link(byId);
  const times = new Map<Draft<T>, Times>();
  const timesOf = (node: Draft<T>) => times.get(node) as Times;
  // Of two that were moved to the same place, the one that said it started earlier was moved further.
  const inOrder = (a: Draft<T>, b: Draft<T>) =>
    timesOf(a).start - timesOf(b).start || timesOf(b).shift - timesOf(a).shift;

  // Where a span at the top stands whose start can't be read: with the first of the others.
  let first = Number.POSITIVE_INFINITY;
  for (const { span } of byId.values()) if (finite(span.start)) first = Math.min(first, span.start);

  const fallback = ({ end }: T) =>
    first < Number.POSITIVE_INFINITY ? first : finite(end) ? end : 0;

  // From the top down: where each one starts, since a parent that moves takes its children along.
  const order: Draft<T>[] = [];
  const place = (node: Draft<T>) => {
    const { span, parent } = node;
    const above = parent && timesOf(parent);
    const said = finite(span.start)
      ? span.start
      : above
        ? above.start - above.shift
        : fallback(span);
    let shift = above?.shift ?? 0;
    let start = said + shift;
    // Only one that moves further gets a shift of its own. The others share their parent's to the last
    // digit, so that what followed right after another still does.
    if (above && start < above.start) {
      start = above.start;
      shift = start - said;
    }
    if (shift > 0) node.flags.push("shifted");
    const ended = finite(span.end);
    const end = ended ? Math.max(start, (span.end as number) + shift) : start;
    times.set(node, { start, end, shift, ended });
    node.depth = parent ? parent.depth + 1 : 0;
  };
  roots.forEach(place);
  roots.sort(inOrder);
  const waiting = [...roots].reverse();
  for (let node = waiting.pop(); node; node = waiting.pop()) {
    order.push(node);
    node.children.forEach(place);
    node.children.sort(inOrder);
    for (let i = node.children.length - 1; i >= 0; i--) waiting.push(node.children[i] as Draft<T>);
  }

  let known = Number.NEGATIVE_INFINITY;
  for (const node of order) known = Math.max(known, timesOf(node).end);
  const until = finite(now) ? now : known;
  // Again from the top down: an open span ends with the first one above it that has an end.
  for (const node of order) {
    const time = timesOf(node);
    if (time.ended) continue;
    const above = node.parent && timesOf(node.parent);
    if (above?.ended) {
      time.ended = true;
      node.flags.push("unfinished");
    }
    time.end = Math.max(time.start, above?.ended ? above.end : until);
  }

  const start = roots[0] ? timesOf(roots[0]).start : 0;
  let end = start;
  for (const node of order) {
    const time = timesOf(node);
    node.offset = time.start - start;
    node.length = time.end - time.start;
    end = Math.max(end, time.end);
  }
  // From the bottom up: what a span has below it.
  for (let i = order.length - 1; i >= 0; i--) {
    const node = order[i] as Draft<T>;
    const time = timesOf(node);
    node.ownTime = node.length;
    let reached = time.start;
    for (const child of node.children) {
      const { start: from, end: to } = timesOf(child);
      // A child may begin after its parent has ended: then it has no part of the parent's time.
      const begin = Math.max(from, reached);
      const stop = Math.min(to, time.end);
      if (stop > begin) {
        node.ownTime -= stop - begin;
        reached = stop;
      }
      node.errors += child.errors + (child.span.status === "error" ? 1 : 0);
    }
    // Fractions leave some noise behind.
    node.ownTime = Math.max(0, node.ownTime);
  }

  return {
    roots,
    byId,
    start,
    end,
    gaps: findGaps(order, start, end, timesOf),
    path: findPath(order, roots, timesOf),
  };
}

/** Hangs every span below its parent and gives those that have none, in the order they came in. */
function link<T extends TraceSpan>(byId: ReadonlyMap<string, Draft<T>>): Draft<T>[] {
  for (const node of byId.values()) {
    const { parentId } = node.span;
    if (parentId === undefined || parentId === null || parentId === "") continue;
    node.parent = byId.get(parentId) ?? null;
    if (!node.parent) node.flags.push("orphan");
  }

  // One whose start can't be read comes after the others.
  const startOf = ({ span }: Draft<T>) =>
    finite(span.start) ? span.start : Number.POSITIVE_INFINITY;
  // The walk that a span was met on. A walk that meets itself has gone round.
  const met = new Map<Draft<T>, Draft<T>>();
  for (const from of byId.values()) {
    let at: Draft<T> | null = from;
    while (at && !met.has(at)) {
      met.set(at, from);
      at = at.parent;
    }
    if (!at || met.get(at) !== from) continue;
    let earliest = at;
    for (let next = at.parent; next && next !== at; next = next.parent) {
      if (startOf(next) < startOf(earliest)) earliest = next;
    }
    earliest.parent = null;
    earliest.flags.push("cycle");
  }

  const roots: Draft<T>[] = [];
  for (const node of byId.values()) (node.parent?.children ?? roots).push(node);
  return roots;
}

function findGaps<T extends TraceSpan>(
  order: readonly Draft<T>[],
  start: number,
  end: number,
  timesOf: (node: Draft<T>) => Times,
): TraceGap[] {
  const steps = order.filter((node) => node.children.length === 0);
  steps.sort((a, b) => timesOf(a).start - timesOf(b).start);
  const gaps: TraceGap[] = [];
  // On the scale of the spans: offset + length isn't always the end, which would leave gaps of
  // nearly nothing between steps that follow each other.
  let reached = start;
  const reach = (from: number, to: number) => {
    if (from > reached) gaps.push({ offset: reached - start, length: from - reached });
    reached = Math.max(reached, to);
  };
  for (const node of steps) {
    const time = timesOf(node);
    // Where somebody begins to wait is still something that happened.
    reach(time.start, node.span.status === "waiting" ? time.start : time.end);
  }
  reach(end, end);
  return gaps;
}

/**
 * Goes back from the end of the trace: the span that ended last, then, among those beside it, the
 * one that ended last before it started, and so on, and the same inside each of them.
 */
function findPath<T extends TraceSpan>(
  order: readonly Draft<T>[],
  roots: readonly Draft<T>[],
  timesOf: (node: Draft<T>) => Times,
): string[] {
  let last = order[0];
  if (!last) return [];
  for (const node of order) if (timesOf(node).end > timesOf(last).end) last = node;

  const path = new Set<Draft<T>>();
  const waiting = [{ among: last.children as readonly Draft<T>[], until: timesOf(last).end }];
  // It may have gone on after its parents had ended. They are on the path: they started it.
  for (let at: Draft<T> | null = last; at; at = at.parent) {
    path.add(at);
    waiting.push({ among: at.parent?.children ?? roots, until: timesOf(at).start });
  }
  for (let step = waiting.pop(); step; step = waiting.pop()) {
    let { until } = step;
    for (const node of [...step.among].sort((a, b) => timesOf(b).end - timesOf(a).end)) {
      const { start, end } = timesOf(node);
      if (end > until || end === start) continue;
      path.add(node);
      waiting.push({ among: node.children, until: end });
      until = start;
    }
  }
  return order.filter((node) => path.has(node)).map(({ id }) => id);
}
