import { round } from "./chart-utils.js";
import type { Graph } from "./graph-data.js";

// The row of an arc diagram: who stands where, which names have room, and how high each arc is. Lengths of text are in
// rem and worked out from the letters, so that a server can place everything already.

export type ArcOrder = "data" | "links" | "group" | "close";

/** The nodes that each one is linked to, itself left out, without repeats. */
export const neighbours = ({ nodes, links }: Graph): number[][] =>
  nodes.map(({ outgoing, incoming }, node) => {
    const found = new Set<number>();
    for (const link of outgoing) found.add(links[link]?.target as number);
    for (const link of incoming) found.add(links[link]?.source as number);
    found.delete(node);
    return [...found].sort((a, b) => a - b);
  });

/** How often "close" goes over the row. More passes hardly change it. */
const PASSES = 24;
/** In a longer row trying every pair would take too long, and nobody could read it anyway. */
const MOST = 200;

/**
 * Brings linked nodes near each other: again and again each goes to the middle of those it is linked to, and the row
 * with the shortest arcs stays. The same graph always gets the same row, which a layout by chance wouldn't.
 */
function closeOrder(linked: readonly (readonly number[])[]): number[] {
  let row = linked.map((_, node) => node);
  const place: number[] = [];
  const lengthOf = (order: readonly number[]) => {
    order.forEach((node, at) => {
      place[node] = at;
    });
    return linked.reduce(
      (sum, others, node) =>
        others.reduce(
          (all, other) => all + Math.abs((place[node] as number) - (place[other] as number)),
          sum,
        ),
      0,
    );
  };
  let best = row;
  let least = lengthOf(row);
  for (let pass = 0; pass < PASSES; pass++) {
    // `place` is the one of `row`. A node without links keeps where it is.
    const wish = linked.map((others, node) => {
      const own = place[node] as number;
      const middle = others.reduce((sum, other) => sum + (place[other] as number), 0);
      return others.length > 0 ? (middle / others.length + own) / 2 : own;
    });
    row = [...row].sort((a, b) => (wish[a] as number) - (wish[b] as number) || a - b);
    const length = lengthOf(row);
    if (length < least) [best, least] = [row, length];
  }
  // Two neighbours change places wherever that makes the arcs shorter.
  row = [...best];
  for (let pass = 0; pass < PASSES && row.length <= MOST; pass++) {
    const before = least;
    for (let at = 0; at + 1 < row.length; at++) {
      const swapped = [...row];
      swapped.splice(at, 2, row[at + 1] as number, row[at] as number);
      const length = lengthOf(swapped);
      if (length < least) [row, least] = [swapped, length];
    }
    if (least === before) break;
  }
  return row;
}

/** The nodes from the start of the row to its end. */
export function arcOrder(graph: Graph, linked: readonly (readonly number[])[], order: ArcOrder) {
  const given = graph.nodes.map((_, node) => node);
  if (order === "close") return closeOrder(linked);
  if (order === "links") {
    const size = (node: number) => linked[node]?.length ?? 0;
    return given.sort((a, b) => size(b) - size(a) || a - b);
  }
  if (order === "group") {
    const groups = groupsOf(graph);
    // Those without a group stand last.
    const rank = (node: number) => {
      const at = groups.indexOf(graph.nodes[node]?.group ?? "");
      return at < 0 ? groups.length : at;
    };
    return given.sort((a, b) => rank(a) - rank(b) || a - b);
  }
  return given;
}

/** The groups in order of appearance. */
export const groupsOf = ({ nodes }: Graph): string[] => [
  ...new Set(nodes.flatMap(({ group }) => (group ? [group] : []))),
];

/** The groups for a legend. One whose nodes were all given the same colour has that, and the others the chart's. */
export const groupLegend = (graph: Graph) =>
  groupsOf(graph).map((name) => {
    const colors = new Set(
      graph.nodes.flatMap(({ group, color }) => (group === name ? [color] : [])),
    );
    return { key: name, label: name, color: colors.size === 1 ? [...colors][0] : undefined };
  });

export interface Arc {
  /** Its place in the graph's links. */
  link: number;
  source: number;
  target: number;
  /** Where it starts and how far it goes, in percent of the row. */
  from: number;
  span: number;
  /** The most of the room above the row that it takes, in percent. A shorter arc is a half circle, and lower. */
  most: number;
  /** Whether it goes back along the row. */
  back: boolean;
}

/** The arcs from the widest to the narrowest, so that the wide ones lie at the back. */
export function arcsOf({ links }: Graph, places: readonly number[]): Arc[] {
  const arcs = links.map(({ source, target }, link) => {
    const [a, b] = [places[source] ?? 0, places[target] ?? 0];
    return { link, source, target, from: Math.min(a, b), span: Math.abs(a - b), back: b < a };
  });
  const widest = arcs.reduce((most, { span }) => Math.max(most, span), 0) || 1;
  return (
    arcs
      // Those that are too wide for a half circle flatten, and the wider ones still pass over the others.
      .map((arc) => ({ ...arc, most: round(55 + (45 * arc.span) / widest) }))
      .sort((a, b) => b.span - a.span || a.link - b.link)
  );
}

/** The width of each dot in rem, by its area. Without any amount they are all left to the chart. */
export function dotSizes(amounts: readonly (number | null)[]): number[] {
  const largest = Math.max(0, ...amounts.map((amount) => amount ?? 0));
  if (largest === 0) return [];
  return amounts.map((amount) =>
    round(0.375 + 0.5 * Math.sqrt(Math.max(0, amount ?? 0) / largest)),
  );
}

/** The size of `text-xs`. */
const FONT = 0.75;
/** The widest a name gets before it goes on in the next line. */
export const NAME = 7;
/** Between two names. */
const GAP = 0.5;

/** About how wide a text is: rather too much than too little. Chinese, Japanese and Korean signs are square. */
const widthOf = (text: string) =>
  Array.from(text).reduce(
    (sum, sign) => sum + (sign > "\u2e7f" ? 1 : /[MWmw@%\p{Lu}]/u.test(sign) ? 0.85 : 0.58),
    0,
  ) * FONT;

/** The width of a name's box and its number of lines, where a line is no longer than `NAME`, and its width in one line. */
export function nameSize(text: string): { width: number; lines: number; full: number } {
  let lines = 1;
  let at = 0;
  let width = 0;
  for (const word of text.split(/\s+/)) {
    const length = widthOf(word);
    if (at > 0 && at + length > NAME) {
      lines += 1;
      at = 0;
    }
    lines += Math.max(0, Math.ceil(length / NAME) - 1);
    at += Math.min(NAME, length);
    width = Math.max(width, at);
    at += 0.3 * FONT;
  }
  const full = widthOf(text);
  // The browser fills the box as far as it may before it breaks a line.
  return { width: lines > 1 ? NAME : width, lines, full };
}

/** The widths of a chart, in rem, from which on more names show. */
export const nameSteps = [0, 20, 28, 36, 48, 64, 80] as const;

/**
 * From which of `nameSteps` on each name has room in the row, or null for never. Whoever has the most `weight` chooses
 * first, and a name that shows in a narrow chart shows in every wider one.
 */
export function nameRoom(
  places: readonly number[],
  widths: readonly number[],
  weights: readonly number[],
): (number | null)[] {
  const from: (number | null)[] = places.map(() => null);
  const ranked = places.map((_, i) => i);
  ranked.sort((a, b) => (weights[b] as number) - (weights[a] as number) || a - b);
  nameSteps.forEach((step, s) => {
    // Less than 15rem is no place for a chart.
    const row = Math.max(15, step);
    const box = (i: number) => {
      const width = widths[i] as number;
      const left = ((places[i] as number) / 100) * row - width / 2;
      // As the chart places them: inside the row.
      const start = Math.max(0, Math.min(row - width, left));
      return [start, start + width] as const;
    };
    for (const i of ranked) {
      if (from[i] !== null) continue;
      const [start, end] = box(i);
      const free = ranked.every((other) => {
        if (from[other] === null) return true;
        const [left, right] = box(other);
        return end + GAP <= left || right + GAP <= start;
      });
      if (free) from[i] = s;
    }
  });
  return from;
}
