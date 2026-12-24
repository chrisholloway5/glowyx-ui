import { type Point, round } from "./chart-utils.js";
import type { Graph } from "./graph-data.js";

export interface SankeyOptions {
  width: number;
  height: number;
  /** The way the flow runs: to the right, or down. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** How thick a node's bar is, along the flow. It shrinks when there are many columns. Default 12. */
  nodeWidth?: number | undefined;
  /** The space between two nodes of a column. It shrinks before it takes a third of the room. Default 12. */
  nodeGap?: number | undefined;
  /**
   * Where a node stands that has a choice of columns: as early as it can ("start"), as late as it can ("end"), or
   * early, but in the last column when nothing leaves it ("spread", the default).
   */
  align?: "start" | "spread" | "end" | undefined;
  /** "auto" orders each column so that few ribbons cross. "data" keeps the nodes' own order. Default "auto". */
  order?: "auto" | "data" | undefined;
  /** How often the columns are gone through to bring linked nodes level. 0 only stacks them, 100 is the most. Default 12. */
  passes?: number | undefined;
}

/** A node's bar, at the node's own place in the list. */
export interface SankeyNode {
  /** Its column, from 0. */
  readonly column: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** What it stands for: the larger of what arrives and what leaves. */
  readonly value: number;
}

/** A link's ribbon, at the link's own place in the list. */
export interface SankeyRibbon {
  /** The middle of its end at the source, and of its end at the target. */
  readonly from: Point;
  readonly to: Point;
  /** Its thickness, the same at both ends: in proportion to its value, but 1 px at least where there is room. */
  readonly width: number;
  /**
   * For a link that closes a cycle, or joins a node to itself: the four corners of its way back, past the last node.
   * It runs level between the second and the third. Null for every other link.
   */
  readonly loop: readonly [Point, Point, Point, Point] | null;
  readonly vertical: boolean;
}

export interface SankeyLayout {
  readonly nodes: readonly SankeyNode[];
  readonly ribbons: readonly SankeyRibbon[];
  /** Where each column starts along the flow, for the names of the stages. */
  readonly columns: readonly number[];
}

const size = (value: number | undefined, otherwise: number) =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : otherwise;

/**
 * Which links close a cycle, and the nodes so that every other link runs forward. Without recursion:
 * a chain of thousands would overflow the stack.
 */
function untangle({ nodes, links }: Graph): { back: boolean[]; sorted: number[] } {
  const back = links.map(() => false);
  const sorted: number[] = [];
  const next = nodes.map(() => 0);
  const state = nodes.map(() => "new" as "new" | "open" | "done");
  const visit = (first: number) => {
    if (state[first] !== "new") return;
    const way = [first];
    state[first] = "open";
    while (way.length > 0) {
      const node = way[way.length - 1] as number;
      const step = next[node] as number;
      next[node] = step + 1;
      const link = nodes[node]?.outgoing[step];
      if (link === undefined) {
        state[node] = "done";
        sorted.push(node);
        way.pop();
        continue;
      }
      const target = links[link]?.target as number;
      if (state[target] === "open") back[link] = true;
      else if (state[target] === "new") {
        state[target] = "open";
        way.push(target);
      }
    }
  };
  // From where the flow begins, so that the link that comes back to it is the one that closes the cycle.
  nodes.forEach(({ incoming }, node) => {
    if (incoming.every((link) => links[link]?.source === node)) visit(node);
  });
  nodes.forEach((_, node) => {
    visit(node);
  });
  return { back, sorted: sorted.reverse() };
}

/** Each node's column, by the longest way to it from a source. */
function columnsOf(
  { nodes, links }: Graph,
  back: readonly boolean[],
  sorted: readonly number[],
  align: SankeyOptions["align"],
): number[] {
  const early = nodes.map(() => 0);
  const toEnd = nodes.map(() => 0);
  const forward = (link: number) => !back[link];
  for (const node of sorted) {
    for (const link of nodes[node]?.outgoing.filter(forward) ?? []) {
      const target = links[link]?.target as number;
      early[target] = Math.max(early[target] as number, (early[node] as number) + 1);
    }
  }
  for (const node of [...sorted].reverse()) {
    for (const link of nodes[node]?.outgoing.filter(forward) ?? []) {
      const target = links[link]?.target as number;
      toEnd[node] = Math.max(toEnd[node] as number, (toEnd[target] as number) + 1);
    }
  }
  const last = early.reduce((a, b) => Math.max(a, b), 0);
  return early.map((column, node) => {
    const alone = column === 0 && toEnd[node] === 0;
    if (alone || align === "start") return column;
    if (align === "end") return last - (toEnd[node] as number);
    return toEnd[node] === 0 ? last : column;
  });
}

/**
 * Where a column's nodes stand, as near as they can to where they want to be: in this order, `gap` apart, inside the
 * room. Those that push each other share the way, the larger moving less.
 */
function settle(
  wanted: readonly number[],
  heights: readonly number[],
  gap: number,
  room: number,
): number[] {
  const blocks: { at: number; weight: number; count: number }[] = [];
  const offsets: number[] = [];
  let used = 0;
  wanted.forEach((want, i) => {
    const height = heights[i] as number;
    offsets.push(used);
    let block = { at: want - used, weight: height || 1, count: 1 };
    for (let above = blocks.at(-1); above && above.at > block.at; above = blocks.at(-1)) {
      blocks.pop();
      const weight = above.weight + block.weight;
      block = {
        at: (above.at * above.weight + block.at * block.weight) / weight,
        weight,
        count: above.count + block.count,
      };
    }
    blocks.push(block);
    used += height + gap;
  });
  const free = Math.max(0, room - (used - gap));
  const starts = blocks.flatMap(({ at, count }) =>
    new Array<number>(count).fill(Math.min(free, Math.max(0, at))),
  );
  return starts.map((start, i) => start + (offsets[i] as number));
}

/**
 * Places a flow in a box: nodes in columns, ribbons between them. Nodes never overlap, and nothing leaves the box. A
 * cycle is no error: the link that closes it runs back past the last node, and the columns make room for it. Only
 * plain arithmetic, so a server and every browser get the same picture.
 */
export function sankeyLayout(graph: Graph, options: SankeyOptions): SankeyLayout {
  const { nodes, links } = graph;
  const { orientation = "horizontal", align = "spread", order = "auto" } = options;
  const vertical = orientation === "vertical";
  // From here on "along" is the way the flow runs, and "across" the way a column runs.
  const along = size(vertical ? options.height : options.width, 0);
  const across = size(vertical ? options.width : options.height, 0);
  if (nodes.length === 0) return { nodes: [], ribbons: [], columns: [] };

  const { back, sorted } = untangle(graph);
  const columnOf = columnsOf(graph, back, sorted, align);
  const columns: number[][] = [];
  columnOf.forEach((column, node) => {
    while (columns.length <= column) columns.push([]);
    columns[column]?.push(node);
  });
  const sourceColumn = (link: number) => columnOf[links[link]?.source as number] as number;
  const targetColumn = (link: number) => columnOf[links[link]?.target as number] as number;

  // The ways back lie inside each other: the shortest is the innermost.
  const loops = links
    .map((_, link) => link)
    .filter((link) => back[link])
    .sort(
      (a, b) => sourceColumn(a) - targetColumn(a) - (sourceColumn(b) - targetColumn(b)) || a - b,
    );
  const depth = new Map(loops.map((link, i) => [link, i]));

  const most = columns.reduce((count, column) => Math.max(count, column.length), 1);
  const gap = Math.min(size(options.nodeGap, 12), across / 3 / Math.max(1, most - 1));
  const bar = Math.min(size(options.nodeWidth, 12), along / 2 / columns.length);
  // What the ways back may take beside a column. With their turns that is less than half of what the bars leave free, so
  // they never meet those of the next column.
  const side = (along / columns.length - bar) / 4;
  const turn = loops.length > 0 ? Math.min(8, side / 2, across / 10) : 0;
  const laneGap = Math.min(3, across / 10 / Math.max(1, loops.length));
  const apart = turn + laneGap * Math.max(0, loops.length - 1);

  // Shares of the largest, so that no sum passes the largest number there is.
  const largest = links.reduce((max, { value }) => Math.max(max, value), 0);
  const parts = links.map(({ value }) => value / largest);
  const sum = (list: readonly number[], widths: readonly number[]) =>
    list.reduce((total, link) => total + (widths[link] as number), 0);
  const measure = (scale: number, least: number) => {
    const widths = parts.map((part) => Math.max(part * scale, least));
    const heights = nodes.map(({ incoming, outgoing }) =>
      Math.max(sum(incoming, widths), sum(outgoing, widths), least),
    );
    return { widths, heights };
  };
  /** How much of its room the fullest place takes: 1 is all of it. */
  const strain = (scale: number, least: number) => {
    const { widths, heights } = measure(scale, least);
    const lanes = sum(loops, widths);
    const leaving = columns.map(() => 0);
    const arriving = columns.map(() => 0);
    for (const link of loops) {
      leaving[sourceColumn(link)] =
        (leaving[sourceColumn(link)] as number) + (widths[link] as number);
      arriving[targetColumn(link)] =
        (arriving[targetColumn(link)] as number) + (widths[link] as number);
    }
    return columns.reduce((max, column, i) => {
      const room = across - apart - gap * (column.length - 1);
      const beside = Math.max(leaving[i] as number, arriving[i] as number);
      return Math.max(max, (sum(column, heights) + lanes) / room, beside > 0 ? beside / side : 0);
    }, 0);
  };
  // Thin ribbons get 1 px. If those alone would fill the box, they get less, and half the room stays for proportion.
  const least = Math.min(1, 0.5 / strain(0, 1));
  let scale = 0;
  if (links.length > 0 && least > 0) {
    // In proportion throughout, this fills the box. It is too much only when thin ribbons take more than their share.
    let high = 1 / strain(1, 0);
    if (strain(high, least) <= 1 + 1e-9) scale = high;
    else {
      for (let i = 0; i < 40; i++) {
        const middle = (scale + high) / 2;
        if (strain(middle, least) <= 1) scale = middle;
        else high = middle;
      }
    }
  }
  const { widths, heights } = measure(scale, least);
  const room = across - (loops.length > 0 ? apart + sum(loops, widths) : 0);

  const tops = nodes.map(() => 0);
  const middle = (node: number) => (tops[node] as number) + (heights[node] as number) / 2;
  // Where each link's middle is on its two nodes, from their tops.
  const leaves = links.map(() => 0);
  const arrives = links.map(() => 0);
  const outgoing = nodes.map((node) => [...node.outgoing]);
  const incoming = nodes.map((node) => [...node.incoming]);
  /** Puts the links on a node in the order of their other ends, the ways back last, the innermost at the edge. */
  const attach = () => {
    const place = (list: number[], end: "source" | "target", offsets: number[]) => {
      const rank = (link: number) =>
        back[link]
          ? Number.MAX_VALUE
          : middle(links[link]?.[end === "source" ? "target" : "source"] as number);
      list.sort((a, b) => rank(a) - rank(b) || (depth.get(b) ?? 0) - (depth.get(a) ?? 0) || a - b);
      let offset = 0;
      for (const link of list) {
        const width = widths[link] as number;
        offsets[link] = offset + width / 2;
        offset += width;
      }
    };
    for (const list of outgoing) place(list, "source", leaves);
    for (const list of incoming) place(list, "target", arrives);
  };
  /** How far the ribbons are from level, the thick ones counting more. */
  const slant = () =>
    links.reduce((total, { source, target }, link) => {
      if (back[link]) return total;
      const from = (tops[source] as number) + (leaves[link] as number);
      const to = (tops[target] as number) + (arrives[link] as number);
      return total + Math.abs(from - to) * (widths[link] as number);
    }, 0);
  /** Whether nothing is linked to it. Such nodes stand last. */
  const alone = (node: number) =>
    nodes[node]?.incoming.length === 0 && nodes[node]?.outgoing.length === 0;
  /** Brings a column level with what it is linked to on one side. */
  const level = (column: number[], before: boolean) => {
    const wanted = new Map<number, { top: number; middle: number }>();
    for (const node of column) {
      let weight = 0;
      let top = 0;
      let center = 0;
      for (const link of (before ? incoming : outgoing)[node] as number[]) {
        if (back[link]) continue;
        const width = widths[link] as number;
        const other = links[link]?.[before ? "source" : "target"] as number;
        const at = (tops[other] as number) + ((before ? leaves : arrives)[link] as number);
        weight += width;
        // By where the other node stands, not the ribbon on it: ribbons there still lie in the order to be changed.
        center += middle(other) * width;
        top += (at - ((before ? arrives : leaves)[link] as number)) * width;
      }
      wanted.set(
        node,
        weight > 0
          ? { top: top / weight, middle: center / weight }
          : { top: tops[node] as number, middle: alone(node) ? Number.MAX_VALUE : middle(node) },
      );
    }
    const want = (node: number) => wanted.get(node) as { top: number; middle: number };
    if (order === "auto") column.sort((a, b) => want(a).middle - want(b).middle);
    const places = settle(
      column.map((node) => want(node).top),
      column.map((node) => heights[node] as number),
      gap,
      room,
    );
    column.forEach((node, i) => {
      tops[node] = places[i] as number;
    });
  };

  for (const column of columns) {
    if (order === "auto") column.sort((a, b) => Number(alone(a)) - Number(alone(b)));
    let top = (room - sum(column, heights) - gap * (column.length - 1)) / 2;
    for (const node of column) {
      tops[node] = Math.max(0, top);
      top += (heights[node] as number) + gap;
    }
  }
  attach();
  let best = [...tops];
  let bestSlant = slant();
  const passes = Math.min(100, size(options.passes, 12));
  for (let pass = 0; pass < passes && bestSlant > 0; pass++) {
    const forward = pass % 2 === 0;
    for (const column of forward ? columns : [...columns].reverse()) level(column, forward);
    attach();
    const now = slant();
    if (now < bestSlant) {
      bestSlant = now;
      best = [...tops];
    }
  }
  best.forEach((top, node) => {
    tops[node] = top;
  });
  attach();

  const last = columns.length - 1;
  // How far each way back goes from its columns before it turns, and what they need at the box's two ends.
  const reaches = new Map<number, { out: number; into: number; lane: number }>();
  const leaving = columns.map(() => turn);
  const arriving = columns.map(() => turn);
  let lane = room + turn;
  for (const link of loops) {
    const width = widths[link] as number;
    const from = sourceColumn(link);
    const to = targetColumn(link);
    const out = (leaving[from] as number) + width / 2;
    const into = (arriving[to] as number) + width / 2;
    reaches.set(link, { out, into, lane: lane + width / 2 });
    leaving[from] = out + width / 2;
    arriving[to] = into + width / 2;
    lane += width + laneGap;
  }
  const extent = (list: number[], column: number) =>
    (list[column] as number) > turn ? (list[column] as number) : 0;
  const start = extent(arriving, 0);
  const pitch = last > 0 ? (along - start - extent(leaving, last) - bar) / last : 0;
  const starts = columns.map((_, i) => start + i * pitch);

  const point = (a: number, b: number): Point => (vertical ? { x: b, y: a } : { x: a, y: b });
  return {
    columns: starts,
    nodes: nodes.map(({ totalIn, totalOut }, node) => ({
      column: columnOf[node] as number,
      ...point(starts[columnOf[node] as number] as number, tops[node] as number),
      width: vertical ? (heights[node] as number) : bar,
      height: vertical ? bar : (heights[node] as number),
      value: Math.max(totalIn, totalOut),
    })),
    ribbons: links.map(({ source, target }, link) => {
      const leave = (starts[sourceColumn(link)] as number) + bar;
      const arrive = starts[targetColumn(link)] as number;
      const from = (tops[source] as number) + (leaves[link] as number);
      const to = (tops[target] as number) + (arrives[link] as number);
      const reach = reaches.get(link);
      return {
        from: point(leave, from),
        to: point(arrive, to),
        width: widths[link] as number,
        loop: reach
          ? [
              point(leave + reach.out, from),
              point(leave + reach.out, reach.lane),
              point(arrive - reach.into, reach.lane),
              point(arrive - reach.into, to),
            ]
          : null,
        vertical,
      };
    }),
  };
}

/** A ribbon as a closed SVG path, to fill. A way back turns its corners round. */
export function ribbonPath({ from, to, width, loop, vertical }: SankeyRibbon): string {
  const half = width / 2;
  // Worked out as if the flow ran to the right. Down is the same picture with x and y changed over.
  const read = (point: Point) => (vertical ? { x: point.y, y: point.x } : point);
  const write = (x: number, y: number) =>
    vertical ? `${round(y)} ${round(x)}` : `${round(x)} ${round(y)}`;
  const start = read(from);
  const end = read(to);
  if (!loop) {
    const middle = (start.x + end.x) / 2;
    const edge = (first: Point, second: Point, side: number) =>
      `${write(first.x, first.y + side)}C${write(middle, first.y + side)} ${write(middle, second.y + side)} ${write(second.x, second.y + side)}`;
    return `M${edge(start, end, -half)}L${edge(end, start, half)}Z`;
  }
  const out = read(loop[0]).x;
  const into = read(loop[3]).x;
  const lane = read(loop[1]).y;
  const leaving = Math.min(out - start.x, (lane - start.y) / 2);
  const arriving = Math.min(end.x - into, (lane - end.y) / 2);
  /** One edge of the way: `by` outside its middle, or inside it when below 0. */
  const edge = (by: number): Point[] => [
    { x: start.x, y: start.y - by },
    { x: out + by, y: start.y - by },
    { x: out + by, y: lane + by },
    { x: into - by, y: lane + by },
    { x: into - by, y: end.y - by },
    { x: end.x, y: end.y - by },
  ];
  const walk = (points: readonly Point[], radii: readonly [number, number], turns: boolean) =>
    points
      .map((at, i) => {
        const before = points[i - 1];
        const after = points[i + 1];
        if (!before || !after) return write(at.x, at.y);
        const radius = Math.max(0, radii[i < 3 ? 0 : 1]);
        const toward = (other: Point) =>
          write(
            at.x + Math.sign(other.x - at.x) * radius,
            at.y + Math.sign(other.y - at.y) * radius,
          );
        return `${toward(before)}A${round(radius)} ${round(radius)} 0 0 ${turns !== vertical ? 1 : 0} ${toward(after)}`;
      })
      .join("L");
  const outside = walk(edge(half), [leaving + half, arriving + half], true);
  const inside = walk(edge(-half).reverse(), [arriving - half, leaving - half], false);
  return `M${outside}L${inside}Z`;
}
