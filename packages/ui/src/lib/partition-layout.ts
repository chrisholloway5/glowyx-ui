import type { HierarchyMark, HierarchyNode, HierarchyRecord } from "./hierarchy-data.js";

export interface PartitionOptions {
  /** Where the node starts: 0 for a share, a percentage or a length, an angle for a ring. Default 0. */
  from?: number | undefined;
  /** Where it ends: 1, 100, a width in px or a full turn. Default 1. */
  to?: number | undefined;
  /** How many levels to give below the node. Default all. */
  levels?: number | undefined;
  /** Neighbours shorter than this, in the unit of `from` and `to`, are merged into one mark. Default 0: none. */
  least?: number | undefined;
}

/** A part of a level, from `start` to `end`. */
export type PartitionSpan<T = HierarchyNode> = HierarchyMark<T> & { start: number; end: number };

/**
 * Divides every level of a branch along one line, which a chart draws as heights, widths or angles. Parents come before
 * their children, and the first is the node itself at level 0. Children fill their parent from its start in the order
 * of the records, and what it has beyond them stays empty at its end. Nodes without a value have no part.
 *
 * Neighbours shorter than `least` become one mark as long as all of them. Nothing is given inside a part that is too
 * short itself: it would be shorter still.
 */
export function partitionLayout<T>(
  node: HierarchyRecord<T>,
  { from = 0, to = 1, levels = Number.POSITIVE_INFINITY, least = 0 }: PartitionOptions = {},
): PartitionSpan<T>[] {
  if (!(node.value > 0)) return [];
  const spans: PartitionSpan<T>[] = [];
  // Positions are shares until the end, so that a part ends exactly where the next one starts.
  const place = (share: number) => (share === 1 ? to : from + (to - from) * share);
  const tooShort = (start: number, end: number) => Math.abs(place(end) - place(start)) < least;

  interface Part {
    span: PartitionSpan<T>;
    start: number;
    end: number;
  }
  const waiting: Part[] = [
    {
      span: {
        id: node.id,
        value: node.value,
        level: 0,
        parent: node.parent,
        open: false,
        node,
        merged: null,
        start: from,
        end: to,
      },
      start: 0,
      end: 1,
    },
  ];
  for (let part = waiting.pop(); part; part = waiting.pop()) {
    const { span, start, end } = part;
    spans.push(span);
    if (!span.node || !(span.level < levels)) continue;
    if (span.level > 0 && tooShort(start, end)) continue;

    const record = span.node;
    const shared = { level: span.level + 1, parent: record, open: false };
    const inside: Part[] = [];
    let small: { child: HierarchyRecord<T>; start: number; end: number }[] = [];
    let runs = 0;
    const add = (mark: HierarchyMark<T>, a: number, b: number) => {
      inside.push({ span: { ...mark, start: place(a), end: place(b) }, start: a, end: b });
    };
    const addOne = (child: HierarchyRecord<T>, a: number, b: number) =>
      add({ ...shared, id: child.id, value: child.value, node: child, merged: null }, a, b);
    const addSmall = () => {
      const [first] = small;
      if (first && small.length === 1) {
        addOne(first.child, first.start, first.end);
      } else if (first) {
        runs += 1;
        const value = Math.min(
          record.value,
          small.reduce((sum, { child }) => sum + child.value, 0),
        );
        const merged = small.map(({ child }) => child);
        const id = `${record.id}//rest${runs > 1 ? runs : ""}`;
        add(
          { ...shared, id, value, node: null, merged },
          first.start,
          (small[small.length - 1] ?? first).end,
        );
      }
      small = [];
    };

    let sum = 0;
    let at = start;
    for (const child of record.children) {
      if (!(child.value > 0)) continue;
      sum += child.value;
      // Never past the parent's end, whatever the adding lost or won on the way.
      const next = Math.min(end, start + (end - start) * Math.min(1, sum / record.value));
      if (tooShort(at, next)) {
        small.push({ child, start: at, end: next });
      } else {
        addSmall();
        addOne(child, at, next);
      }
      at = next;
    }
    addSmall();
    span.open = inside.length > 0;
    for (let i = inside.length - 1; i >= 0; i--) waiting.push(inside[i] as Part);
  }
  return spans;
}
