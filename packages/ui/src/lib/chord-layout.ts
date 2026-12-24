import { round } from "./chart-utils.js";
import type { Graph } from "./graph-data.js";

export interface ChordOptions {
  /** The space between two groups, in degrees. With many groups it shrinks, to a third of the circle for all. Default 2. */
  gap?: number | undefined;
  /**
   * True gives each direction a ribbon of its own, which ends in a point at its target. False joins a pair in one,
   * thicker at the end that sends more; a pair with links one way only counts as going both ways. Default true.
   */
  directed?: boolean | undefined;
  /** The groups' order around the circle: the nodes' own, or the largest first. Default "data". */
  sort?: "data" | "value" | undefined;
  /** The least a ribbon's end takes, in degrees, where there is room. 57.3 / radius is 1 px. Default 0.4. */
  least?: number | undefined;
}

/** A stretch of the circle, in degrees: clockwise from 12 o'clock. */
export interface ChordArc {
  readonly start: number;
  readonly end: number;
  /** What it stands for. */
  readonly value: number;
}

/** One end of a ribbon, on the arc of its group. */
export interface ChordEnd extends ChordArc {
  /** The group's place in the graph's nodes. */
  readonly node: number;
}

export interface ChordRibbon {
  /** Where it comes from, or for a pair the end that sends more. */
  readonly source: ChordEnd;
  readonly target: ChordEnd;
  /** The places in the graph's links of all that it stands for. */
  readonly links: readonly number[];
  readonly directed: boolean;
}

export interface ChordLayout {
  /** Each node's arc, at the node's own place in the list. One without links starts where it ends. */
  readonly groups: readonly ChordArc[];
  /** From the largest to the smallest, so that small ones drawn in this order lie on top. */
  readonly ribbons: readonly ChordRibbon[];
}

/** A length in degrees, or what stands in for one that isn't. */
const degrees = (value: number | undefined, otherwise: number) =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : otherwise;

interface Pair {
  source: number;
  target: number;
  sent: number;
  returned: number;
  links: number[];
}

interface Draft {
  node: number;
  other: number;
  /** 0 where a ribbon leaves, 1 where it arrives. */
  arrives: 0 | 1;
  value: number;
  start: number;
  end: number;
}

/**
 * Shares a circle among the nodes by the size of their links, and gives each link its place on both arcs. The ends on
 * an arc follow the circle, so ribbons between neighbours never cross. Double links share a ribbon.
 */
export function chordLayout(
  { nodes, links }: Graph,
  { gap, directed = true, sort = "data", least }: ChordOptions = {},
): ChordLayout {
  const largest = links.reduce((max, { value }) => Math.max(max, value), 0);
  // Counted in the largest link when numbers are so far out that their sums or shares would be infinite.
  const unit = largest > 1e100 || largest < 1e-100 ? largest : 1;
  const pairs = new Map<number, Pair>();
  links.forEach(({ source, target, value }, link) => {
    const turned = !directed && source > target;
    const [from, to] = turned ? [target, source] : [source, target];
    const key = from * nodes.length + to;
    const pair = pairs.get(key) ?? { source: from, target: to, sent: 0, returned: 0, links: [] };
    pairs.set(key, pair);
    pair[turned ? "returned" : "sent"] += value / unit;
    pair.links.push(link);
  });

  const onNode: Draft[][] = nodes.map(() => []);
  const ends: Draft[] = [];
  const attach = (node: number, other: number, value: number, arrives: 0 | 1): Draft => {
    const end = { node, other, arrives, value, start: 0, end: 0 };
    onNode[node]?.push(end);
    ends.push(end);
    return end;
  };
  const drafts = [...pairs.values()].map(({ source, target, sent, returned, links: joined }) => {
    if (directed) {
      return {
        source: attach(source, target, sent, 0),
        target: attach(target, source, sent, 1),
        joined,
      };
    }
    const first = attach(source, target, sent || returned, 0);
    const second = source === target ? first : attach(target, source, returned || sent, 1);
    const [more, less] = second.value > first.value ? [second, first] : [first, second];
    return { source: more, target: less, joined };
  });

  const sum = (list: readonly Draft[]) => list.reduce((total, { value }) => total + value, 0);
  const totals = onNode.map(sum);
  const around = nodes.map((_, node) => node);
  if (sort === "value") {
    around.sort((a, b) => (totals[b] as number) - (totals[a] as number) || a - b);
  }
  const places: number[] = [];
  around.forEach((node, place) => {
    places[node] = place;
  });

  const count = onNode.filter((list) => list.length > 0).length;
  // One group alone is a full ring.
  const space = count > 1 ? Math.min(degrees(gap, 2), 120 / count) : 0;
  const room = 360 - space * count;
  const floor = Math.min(degrees(least, 0.4), room / 2 / Math.max(1, ends.length));
  // What the smallest are given comes off the rest, which may make others too small in turn.
  let scale = room / sum(ends);
  for (let raised = 0; ; ) {
    const large = ends.filter(({ value }) => value * scale >= floor);
    // Also when there are fewer than before: rounding can put one that takes exactly the least on either side in turn.
    if (ends.length - large.length <= raised) break;
    raised = ends.length - large.length;
    scale = (room - raised * floor) / sum(large);
  }

  const groups: ChordArc[] = nodes.map(() => ({ start: 0, end: 0, value: 0 }));
  let angle = space / 2;
  const real = (value: number) => Math.min(Number.MAX_VALUE, value * unit);
  for (const node of around) {
    const list = onNode[node] as Draft[];
    const start = angle;
    // Backwards round the circle: the neighbour before it first, the one after it last, and then itself. Of there and
    // back, what leaves comes first on both arcs, so the two ribbons lie side by side.
    const distance = ({ other }: Draft) =>
      ((places[node] as number) - (places[other] as number) + nodes.length) % nodes.length ||
      nodes.length;
    for (const end of list.sort((a, b) => distance(a) - distance(b) || a.arrives - b.arrives)) {
      end.start = angle;
      angle += Math.max(floor, end.value * scale);
      end.end = angle;
    }
    groups[node] = { start, end: angle, value: real(totals[node] as number) };
    if (list.length > 0) angle += space;
  }

  const finished = ({ node, start, end, value }: Draft): ChordEnd => ({
    node,
    start,
    end,
    value: real(value),
  });
  return {
    groups,
    ribbons: drafts
      .sort((a, b) => b.source.value - a.source.value)
      .map(({ source, target, joined }) => ({
        source: finished(source),
        target: finished(target),
        links: joined,
        directed,
      })),
  };
}

/** The tip of a wide end stands out this far to either side of its middle, in degrees. */
const TIP = 8;

/**
 * A ribbon as a closed SVG path around 0,0, to fill. A directed one ends in a point on the circle, and what stays
 * inside a group is a hump on its arc.
 */
export function chordPath({ source, target, directed }: ChordRibbon, radius: number): string {
  const outer = Number.isFinite(radius) ? Math.max(0, radius) : 0;
  const at = (angle: number, away = outer) => {
    const turn = (angle * Math.PI) / 180;
    return `${round(away * Math.sin(turn))} ${round(-away * Math.cos(turn))}`;
  };
  /** Along the circle from one angle to another. In halves, because an arc from a point to itself draws nothing. */
  const arc = (from: number, to: number, away = outer) => {
    const r = round(away);
    return `A${r} ${r} 0 0 1 ${at((from + to) / 2, away)}A${r} ${r} 0 0 1 ${at(to, away)}`;
  };
  if (source.node === target.node) {
    // As high as it is wide, more or less: seen when it is narrow, and small when it is wide.
    const span = ((target.end - source.start) * Math.PI) / 180;
    const inner = outer * (1 - Math.min(0.6, Math.max(0.15, span * 0.7)));
    return `M${at(source.start)}${arc(source.start, target.end)}C${at(target.end, inner)} ${at(source.start, inner)} ${at(source.start)}Z`;
  }
  const from = `M${at(source.start)}${arc(source.start, source.end)}`;
  const back = `Q0 0 ${at(source.start)}Z`;
  if (!directed) return `${from}Q0 0 ${at(target.start)}${arc(target.start, target.end)}${back}`;
  const middle = (target.start + target.end) / 2;
  const half = (target.end - target.start) / 2;
  // No longer than it is wide, so that a thin ribbon doesn't end in a needle.
  const neck = outer * (1 - Math.min(0.08, (half * Math.PI) / 90));
  const [left, right] = [middle - Math.min(half, TIP), middle + Math.min(half, TIP)];
  const shoulder = (a: number, b: number) => (half > TIP ? arc(a, b, neck) : "");
  return `${from}Q0 0 ${at(target.start, neck)}${shoulder(target.start, left)}L${at(middle)}L${at(right, neck)}${shoulder(right, target.end)}${back}`;
}
