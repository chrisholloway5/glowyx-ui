/** A step as the layout needs it. More fields do no harm, so a chart passes its own nodes. */
export interface LayeredNode {
  id: string;
  /** The lane it belongs to, when the options name lanes. */
  group?: string | null | undefined;
}

/** A link by its two ends: their ids, or their places in `nodes`. */
export interface LayeredLink {
  source: string | number;
  target: string | number;
}

export interface LayeredSize {
  width: number;
  height: number;
}

export interface LayeredPoint {
  x: number;
  y: number;
}

/** A box by its top left corner and its size. */
export interface LayeredBox extends LayeredPoint, LayeredSize {
  id: string;
}

export interface LayeredLayoutOptions<
  N extends LayeredNode = LayeredNode,
  L extends LayeredLink = LayeredLink,
> {
  /** A node's size, or one for all. */
  nodeSize: LayeredSize | ((node: N) => LayeredSize);
  /** Where the links lead. "left" is for pages that read from right to left. Default "down". */
  direction?: "down" | "right" | "left" | undefined;
  /** The room between two nodes of one layer. Default 24. */
  gapAcross?: number | undefined;
  /** The room between two layers at least. It grows where many links turn in it. Default 48. */
  gapAlong?: number | undefined;
  /** Gives the nodes of each `group` a lane of their own, in this order. All others share one after them. */
  lanes?: readonly string[] | undefined;
  /**
   * Where on its side of the node a link starts and ends, measured from the node's top, or from its left when the
   * layout goes down. Links with the same port share it, and each may stand 3 px beside it, to run straight or clear of
   * another. Without it the links share the side evenly.
   */
  ports?:
    | ((link: L, index: number) => { source?: number | undefined; target?: number | undefined })
    | undefined;
}

export interface LayeredLayout {
  /** The size of the whole picture. It starts at 0, 0. */
  width: number;
  height: number;
  /** In the order of the nodes given. */
  nodes: LayeredBox[];
  /**
   * In the order of the links given, each from its source to its target: the points where it turns, with right angles.
   * Empty for a link to an unknown node.
   */
  routes: LayeredPoint[][];
  /** The lanes that have nodes in them, each round its own nodes. The one of the others has the id "". */
  lanes: LayeredBox[];
}

/** Something in a layer: a node, or the place where a long link passes. In here all goes down. */
interface Item {
  node: boolean;
  x: number;
  /** How far it reaches to the left and to the right of x. */
  before: number;
  after: number;
  height: number;
  layer: number;
  lane: number;
  /** Its place in the layer. */
  order: number;
  above: Hop[];
  below: Hop[];
}

/** The part of a link between two layers next to each other. */
interface Hop {
  link: number;
  upper: Item;
  lower: Item;
  /** Where it leaves the upper item and reaches the lower one, from their x. */
  start: number;
  end: number;
  /** Whether the caller said where. */
  startGiven: boolean;
  endGiven: boolean;
  /** The track it crosses the gap on, or -1 when it goes straight down. */
  track: number;
}

/** Two links next to each other keep this much apart. */
const TRACK = 12;
/** The room an arrow head needs between a node and the first turn. */
const HEAD = 18;
/** How far the first loop reaches out in front of a node: less than the first track. */
const LOOP = 14;
/** How far a link may end beside its port: still on the row the port stands for. */
const PORT = 3;

const size = (value: number) => (value > 0 && value < Number.POSITIVE_INFINITY ? value : 0);

// Whole hundredths, so that two ends that are to be in one line are.
const hundredth = (value: number) => Math.round(value * 100) / 100;
const startOf = (hop: Hop) => hundredth(hop.upper.x + hop.start);
const endOf = (hop: Hop) => hundredth(hop.lower.x + hop.end);

/**
 * Which links have to be turned round so that none leads back: those that close a circle on a walk that begins at the
 * nodes nothing leads to, then takes the rest in the order given.
 */
function turned(count: number, links: readonly (readonly [number, number] | null)[]): Set<number> {
  const out: number[][] = Array.from({ length: count }, () => []);
  const entered = new Set<number>();
  links.forEach((link, i) => {
    if (!link) return;
    out[link[0]]?.push(i);
    entered.add(link[1]);
  });
  const back = new Set<number>();
  // Missing: not seen. True: on the way here. False: done.
  const open = new Map<number, boolean>();
  const walk = (root: number) => {
    if (open.has(root)) return;
    open.set(root, true);
    const way = [{ node: root, next: 0 }];
    for (let at = way.at(-1); at; at = way.at(-1)) {
      const i = out[at.node]?.[at.next++];
      if (i === undefined) {
        open.set(at.node, false);
        way.pop();
        continue;
      }
      const to = (links[i] as readonly [number, number])[1];
      const state = open.get(to);
      if (state) back.add(i);
      if (state !== undefined) continue;
      open.set(to, true);
      way.push({ node: to, next: 0 });
    }
  };
  for (let node = 0; node < count; node++) if (!entered.has(node)) walk(node);
  for (let node = 0; node < count; node++) walk(node);
  return back;
}

/** Each item's layer: one below the lowest that leads to it. One that nothing leads to stands right above its next. */
function layer(items: readonly Item[]) {
  const waiting = new Map(items.map((item) => [item, item.above.length]));
  const ready = items.filter((item) => item.above.length === 0);
  for (const item of ready) {
    for (const { lower } of item.below) {
      lower.layer = Math.max(lower.layer, item.layer + 1);
      const left = (waiting.get(lower) ?? 0) - 1;
      waiting.set(lower, left);
      if (left === 0) ready.push(lower);
    }
  }
  for (const item of items) {
    if (item.above.length > 0 || item.below.length === 0) continue;
    item.layer = item.below.reduce((least, hop) => Math.min(least, hop.lower.layer), Infinity) - 1;
  }
}

/** How often links cross between a layer and the one above it. */
function crossings(items: readonly Item[], above: number): number {
  // Counts, for each hop from left to right, those before it that end further right, in a tree of sums.
  const sums = new Array<number>(above + 1).fill(0);
  let seen = 0;
  let count = 0;
  for (const item of items) {
    const ends = item.above.map((hop) => hop.upper.order + 1);
    for (const end of ends) {
      let left = 0;
      for (let i = end; i > 0; i -= i & -i) left += sums[i] as number;
      count += seen - left;
    }
    for (const end of ends) {
      seen += 1;
      for (let i = end; i <= above; i += i & -i) sums[i] = (sums[i] as number) + 1;
    }
  }
  return count;
}

const number = (items: readonly Item[]) => {
  items.forEach((item, i) => {
    item.order = i;
  });
};

/** Orders each layer by the medians of its neighbours, eight times up and down, and keeps the best. */
function arrange(layers: Item[][]) {
  for (const items of layers) {
    items.sort((a, b) => a.lane - b.lane);
    number(items);
  }
  const count = () =>
    layers.reduce((sum, items, i) => sum + crossings(items, layers[i - 1]?.length ?? 0), 0);
  let best = layers.map((items) => [...items]);
  let least = count();
  for (let pass = 0; pass < 8 && least > 0; pass++) {
    const down = pass % 2 === 0;
    for (let i = 1; i < layers.length; i++) {
      const items = layers[down ? i : layers.length - 1 - i] as Item[];
      const beside = layers[down ? i - 1 : layers.length - i] as Item[];
      const middles = new Map(
        items.map((item) => {
          const near = (
            down ? item.above.map((hop) => hop.upper) : item.below.map((hop) => hop.lower)
          )
            .map((other) => (other.order + 0.5) / beside.length)
            .sort((a, b) => a - b);
          const half = near.length >> 1;
          const middle =
            near.length === 0
              ? (item.order + 0.5) / items.length
              : near.length % 2 === 1
                ? (near[half] as number)
                : ((near[half - 1] as number) + (near[half] as number)) / 2;
          return [item, middle];
        }),
      );
      items.sort(
        (a, b) => a.lane - b.lane || (middles.get(a) as number) - (middles.get(b) as number),
      );
      number(items);
    }
    const now = count();
    if (now < least) {
      least = now;
      best = layers.map((items) => [...items]);
    }
  }
  best.forEach((items, i) => {
    layers[i] = items;
    number(items);
  });
}

/** A place on a node's side, given from where the side begins, as the distance from the node's x. */
const portOn = (item: Item, given = item.before) =>
  Math.min(item.before, Math.max(-item.before, given - item.before)) || 0;

/** Shares a node's side among its links, in the order in which they leave. */
function sharePorts(item: Item, width: number) {
  if (!item.node) return;
  const share = (hops: Hop[], place: (hop: Hop) => number, key: "start" | "end") => {
    hops.sort((a, b) => place(a) - place(b) || a.link - b.link);
    const free = hops.filter((hop) => !hop[key === "start" ? "startGiven" : "endGiven"]);
    const room = width - 2 * Math.min(TRACK, width / 4);
    const step = Math.min(TRACK * 1.5, room / Math.max(1, free.length - 1));
    free.forEach((hop, i) => {
      hop[key] = (i - (free.length - 1) / 2) * step;
    });
  };
  share(item.above, (hop) => hop.upper.order, "end");
  share(item.below, (hop) => hop.lower.order, "start");
}

/** The least distance between two neighbours' x. */
const apart = (a: Item, b: Item, gap: number) =>
  a.after + b.before + (a.node && b.node ? gap : a.node || b.node ? TRACK * 1.5 : TRACK);

/** Moves the items of one layer as near as they can get to where their neighbours want them, without an overlap. */
function pull(items: readonly Item[], hopsOf: (item: Item) => readonly Hop[], gap: number) {
  // Neighbours that want past each other become one block at the mean of what they want, over and over.
  const blocks: { sum: number; weight: number; from: number }[] = [];
  const offsets: number[] = [];
  let offset = 0;
  items.forEach((item, i) => {
    const before = items[i - 1];
    if (before) offset += apart(before, item, gap);
    offsets.push(offset);
    let sum = 0;
    let weight = 0;
    for (const hop of hopsOf(item)) {
      const up = hop.lower === item;
      const other = up ? hop.upper : hop.lower;
      // Another lane has places of its own.
      if (other.lane !== item.lane) continue;
      // A long link is to be straight. Its ends hardly count beside nodes that stand right under each other.
      const pulls = item.node && other.node ? 1 : item.node || other.node ? 0.01 : 8;
      sum += pulls * (up ? startOf(hop) - hop.end : endOf(hop) - hop.start);
      weight += pulls;
    }
    if (weight === 0) {
      weight = 0.001;
      sum = item.x * weight;
    }
    let block = { sum: sum - offset * weight, weight, from: i };
    for (let last = blocks.at(-1); last; last = blocks.at(-1)) {
      if (last.sum / last.weight <= block.sum / block.weight) break;
      blocks.pop();
      block = {
        sum: last.sum + block.sum,
        weight: last.weight + block.weight,
        from: last.from,
      };
    }
    blocks.push(block);
  });
  blocks.forEach(({ sum, weight, from }, i) => {
    const to = blocks[i + 1]?.from ?? items.length;
    for (let k = from; k < to; k++) {
      (items[k] as Item).x = sum / weight + (offsets[k] as number);
    }
  });
}

/** Gives the items of one lane their x. */
function place(layers: readonly (readonly Item[])[], gap: number) {
  for (const items of layers) {
    let x = 0;
    items.forEach((item, i) => {
      const before = items[i - 1];
      if (before) x += apart(before, item, gap);
      item.x = x;
    });
    for (const item of items) item.x -= x / 2;
  }
  const upwards = [...layers].reverse();
  for (let round = 0; round < 5; round++) {
    for (const items of layers) pull(items, (item) => item.above, gap);
    for (const items of upwards) pull(items, (item) => item.below, gap);
  }
  for (const items of layers) pull(items, (item) => [...item.above, ...item.below], gap);
}

/** Puts the places where a long link passes under each other, as far as their neighbours let them. */
function straighten(hops: readonly Hop[], layers: readonly (readonly Item[])[], gap: number) {
  const first = hops[0] as Hop;
  const last = hops.at(-1) as Hop;
  let run: Item[] = [];
  let low = -Infinity;
  let high = Infinity;
  let want = startOf(first);
  const close = () => {
    // Right under where it comes from if it can, or as near to that as there is room.
    const x = low > high ? (low + high) / 2 : Math.min(high, Math.max(low, want));
    for (const item of run) item.x = x;
  };
  for (const { lower: item } of hops.slice(0, -1)) {
    const items = layers[item.layer] as readonly Item[];
    const left = items[item.order - 1];
    const right = items[item.order + 1];
    const least = left?.lane === item.lane ? left.x + apart(left, item, gap) : -Infinity;
    const most = right?.lane === item.lane ? right.x - apart(item, right, gap) : Infinity;
    // Two or three pixels nearer to a neighbour are nothing, but a turn that small looks like a mistake.
    if (run.length > 0 && Math.max(low, least) > Math.min(high, most) + 3) {
      close();
      want = run[0]?.x ?? want;
      run = [];
      low = -Infinity;
      high = Infinity;
    }
    run.push(item);
    low = Math.max(low, least);
    high = Math.min(high, most);
  }
  const end = endOf(last);
  if (want < low || want > high) want = end;
  close();
}

/** Moves two ports a little apart, with all links that share them, where one link arrives under the start of another. */
function dodge(hops: readonly Hop[], hop: Hop, under: Hop, moved: Set<Hop>) {
  const { lower, end } = hop;
  const { upper, start } = under;
  const arriving = hops.filter((one) => one.lower === lower && one.end === end);
  const leaving = upper.node
    ? hops.filter((one) => one.upper === upper && one.start === start)
    : [];
  const all = [...arriving, ...leaving];
  // One that goes straight down would get a turn of a few pixels, and one moved twice would leave its row.
  if (all.some((one) => moved.has(one) || startOf(one) === endOf(one))) return;
  for (const one of all) moved.add(one);
  const by = startOf(under) > endOf(hop) ? -PORT : PORT;
  for (const one of arriving) one.end = portOn(lower, lower.before + end + by);
  for (const one of leaving) one.start = portOn(upper, upper.before + start - by);
}

/** Gives the links in one gap a track each, so that none lies on another. Returns how many tracks it takes. */
function track(hops: readonly Hop[]): number {
  for (const hop of hops) {
    // A turn of a few pixels looks like a mistake, so the end on a node gives way: far when it has its side for itself.
    const off = endOf(hop) - startOf(hop);
    if (off === 0) continue;
    const fits = (item: Item, own: readonly Hop[], given: boolean) => {
      const most = given ? PORT : own.length === 1 ? Math.min(12, item.before / 2) : 5;
      return item.node && Math.abs(off) <= most;
    };
    // From the rounded place, not by the distance, which can round to a hundredth beside it.
    if (fits(hop.upper, hop.upper.below, hop.startGiven)) hop.start = endOf(hop) - hop.upper.x;
    else if (fits(hop.lower, hop.lower.above, hop.endGiven)) hop.end = startOf(hop) - hop.lower.x;
  }
  const right = hops.filter((hop) => endOf(hop) > startOf(hop));
  const left = hops.filter((hop) => endOf(hop) < startOf(hop));
  // Those that go right come first, the rightmost on top; then those that go left, the leftmost on top. So the ways
  // down cross as few of the others as they can.
  right.sort((a, b) => startOf(b) - startOf(a) || endOf(b) - endOf(a));
  left.sort((a, b) => startOf(a) - startOf(b) || endOf(a) - endOf(b));
  const moved = new Set<Hop>();
  for (const hop of right) {
    // Where one arrives right under the start of another that turns below it, the two would lie on each other.
    const under = left.find((other) => Math.abs(startOf(other) - endOf(hop)) < 5);
    if (!under) continue;
    const { lower } = hop;
    if (hop.endGiven && lower.node) {
      dodge(hops, hop, under, moved);
      continue;
    }
    const at = endOf(hop);
    // The first place beside it that is on the node still, and not on a third link.
    const by = [5, -5, 8, -8].find(
      (step) =>
        !(lower.node && Math.abs(hop.end + step) > lower.before) &&
        hops.every(
          (other) =>
            other === hop ||
            (Math.abs(startOf(other) - at - step) >= 4 && Math.abs(endOf(other) - at - step) >= 4),
        ),
    );
    if (by === undefined) continue;
    if (lower.node) hop.end += by;
    // A long link moves all the way down, so that it stays straight.
    else for (let one = lower; !one.node; one = (one.below[0] as Hop).lower) one.x += by;
  }
  const taken: { from: number; to: number; track: number }[] = [];
  let tracks = 0;
  for (const hop of [...right, ...left]) {
    const from = Math.min(startOf(hop), endOf(hop)) - 6;
    const to = Math.max(startOf(hop), endOf(hop)) + 6;
    hop.track = 0;
    for (const other of taken) {
      if (other.from < to && other.to > from) hop.track = Math.max(hop.track, other.track + 1);
    }
    taken.push({ from, to, track: hop.track });
    tracks = Math.max(tracks, hop.track + 1);
  }
  return tracks;
}

/** The nodes that hang together get one number, those without a link share the last. */
function partsOf(count: number, links: readonly (readonly [number, number] | null)[]): number[] {
  const near: number[][] = Array.from({ length: count }, () => []);
  for (const link of links) {
    if (!link || link[0] === link[1]) continue;
    near[link[0]]?.push(link[1]);
    near[link[1]]?.push(link[0]);
  }
  const parts = new Array<number>(count).fill(count);
  for (let node = 0; node < count; node++) {
    if (parts[node] !== count || near[node]?.length === 0) continue;
    const queue = [node];
    parts[node] = node;
    for (const one of queue) {
      for (const next of near[one] ?? []) {
        if (parts[next] !== count) continue;
        parts[next] = node;
        queue.push(next);
      }
    }
  }
  return parts;
}

/**
 * Places the steps of a flow in layers, so that links lead one way, and finds a way for each link round the nodes.
 * Links that lead back are drawn back. The same input gives the same picture on every machine.
 */
export function layeredLayout<N extends LayeredNode, L extends LayeredLink>(
  graph: { nodes: readonly N[]; links: readonly L[] },
  options: LayeredLayoutOptions<N, L>,
): LayeredLayout {
  const { nodes, links } = graph;
  const { nodeSize, direction = "down", lanes, ports } = options;
  const gapAcross = Math.max(TRACK, size(options.gapAcross ?? 24));
  const gapAlong = Math.max(2 * HEAD, size(options.gapAlong ?? 48));
  const down = direction === "down";

  const places = new Map<string, number>();
  nodes.forEach((node, i) => {
    if (!places.has(node.id)) places.set(node.id, i);
  });
  const find = (end: string | number) => (typeof end === "number" ? end : (places.get(end) ?? -1));
  const ends = links.map(({ source, target }): readonly [number, number] | null => {
    const pair = [find(source), find(target)] as const;
    return pair.every((end) => nodes[end]) ? pair : null;
  });

  const parts = partsOf(nodes.length, ends);
  const items = nodes.map((node, i): Item => {
    const given = typeof nodeSize === "function" ? nodeSize(node) : nodeSize;
    const half = size(down ? given.width : given.height) / 2;
    const lane = lanes ? lanes.indexOf(node.group ?? "") : (parts[i] as number);
    return {
      node: true,
      x: 0,
      before: half,
      after: half,
      height: size(down ? given.height : given.width),
      layer: 0,
      lane: lane < 0 ? (lanes?.length ?? 0) : lane,
      order: 0,
      above: [],
      below: [],
    };
  });
  const halves = items.map((item) => item.after);

  // Every link once from the upper to the lower layer, whichever way it leads.
  const back = turned(nodes.length, ends);
  const whole: (Hop | null)[] = ends.map((pair, link) => {
    if (!pair || pair[0] === pair[1]) return null;
    const [from, to] = back.has(link) ? [pair[1], pair[0]] : pair;
    const upper = items[from] as Item;
    const lower = items[to] as Item;
    const given = ports?.(links[link] as L, link) ?? {};
    const start = back.has(link) ? given.target : given.source;
    const end = back.has(link) ? given.source : given.target;
    const hop: Hop = {
      link,
      upper,
      lower,
      start: portOn(upper, start),
      end: portOn(lower, end),
      startGiven: start !== undefined,
      endGiven: end !== undefined,
      track: -1,
    };
    upper.below.push(hop);
    lower.above.push(hop);
    return hop;
  });
  layer(items);

  // Nodes without a link stand after the others, under each other, as far down as the picture goes.
  const loose = items.filter((item) => item.above.length + item.below.length === 0);
  const deepest = items.reduce((most, item) => Math.max(most, item.layer), 0) + 1;
  const rows = Math.max(deepest, Math.ceil(Math.sqrt(loose.length)));
  loose.forEach((item, i) => {
    item.layer = i % rows;
  });

  // Loops take room at the side of their node.
  const loops: { link: number; item: Item; half: number; out: number }[] = [];
  const ported = new Map<Item, { link: number; start: number; end: number }[]>();
  ends.forEach((pair, link) => {
    if (!pair || pair[0] !== pair[1]) return;
    const item = items[pair[0]] as Item;
    const { source, target } = ports?.(links[link] as L, link) ?? {};
    if (source !== undefined || target !== undefined) {
      let start = portOn(item, source);
      let end = portOn(item, target);
      if (Math.abs(end - start) < 2 * PORT) {
        // There and back on one line would be no loop.
        const middle = (start + end) / 2;
        const half = end < start ? -PORT : PORT;
        start = portOn(item, item.before + middle - half);
        end = portOn(item, item.before + middle + half);
      }
      ported.set(item, [...(ported.get(item) ?? []), { link, start, end }]);
      return;
    }
    item.after += TRACK * 1.5;
    loops.push({ link, item, half: halves[pair[0]] as number, out: item.after });
  });

  const layers: Item[][] = [];
  const put = (item: Item) => {
    while (layers.length <= item.layer) layers.push([]);
    layers[item.layer]?.push(item);
  };
  // Depth first, so that each branch starts beside itself. Where a link passes layers, it gets a place in each.
  const chains: Hop[][] = links.map(() => []);
  const done = new Set<Item>();
  const visit = (root: Item) => {
    const stack = [root];
    for (let item = stack.pop(); item; item = stack.pop()) {
      if (done.has(item)) continue;
      done.add(item);
      put(item);
      for (const hop of [...item.below].reverse()) stack.push(hop.lower);
    }
  };
  for (const hop of whole) {
    if (!hop) continue;
    const { link, lower, end } = hop;
    const chain = chains[link] as Hop[];
    chain.push(hop);
    let at = hop;
    for (let next = hop.upper.layer + 1; next < lower.layer; next++) {
      const pass: Item = {
        node: false,
        x: 0,
        before: 0,
        after: 0,
        height: 0,
        layer: next,
        lane: hop.upper.lane,
        order: 0,
        above: [at],
        below: [],
      };
      at.lower = pass;
      at.end = 0;
      at = { ...hop, upper: pass, lower, start: 0, end };
      pass.below.push(at);
      chain.push(at);
    }
    if (at !== hop) lower.above[lower.above.indexOf(hop)] = at;
  }
  for (const item of items) if (item.above.length === 0) visit(item);

  arrange(layers);
  items.forEach((item, i) => {
    sharePorts(item, 2 * (halves[i] as number));
  });

  // Each lane is placed by itself, then they stand beside each other.
  const boxes: LayeredBox[] = [];
  const laneIds = [...new Set(items.map((item) => item.lane))].sort((a, b) => a - b);
  let edge = 0;
  for (const lane of laneIds) {
    const own = layers.map((all) => all.filter((item) => item.lane === lane));
    place(own, gapAcross);
    const long = chains.filter((chain) => chain.length > 1 && chain[0]?.upper.lane === lane);
    // Again, because one that has moved makes room for the next.
    for (let round = 0; round < 3; round++) {
      for (const chain of long) straighten(chain, layers, gapAcross);
    }
    const all = own.flat();
    const left = all.reduce((least, item) => Math.min(least, item.x - item.before), Infinity);
    for (const item of all) item.x += edge - left;
    const right = all.reduce((most, item) => Math.max(most, item.x + item.after), edge);
    boxes.push({ id: lanes?.[lane] ?? "", x: edge, y: 0, width: right - edge, height: 0 });
    edge = right + gapAcross * (lanes ? 2 : 1);
  }

  // Down the layers: each as high as its highest node, each gap as wide as its tracks need.
  const tops: number[] = [];
  const heights: number[] = [];
  const firstTracks: number[] = [];
  let y = 0;
  layers.forEach((all, i) => {
    const height = all.reduce((most, item) => Math.max(most, item.height), 0);
    const tracks = track(all.flatMap((item) => item.below));
    const looped = all.reduce((most, item) => Math.max(most, ported.get(item)?.length ?? 0), 1) - 1;
    const turns = Math.max(0, tracks - 1) * TRACK;
    const gap = Math.max(gapAlong, 2 * HEAD + turns + looped * TRACK);
    tops[i] = y;
    heights[i] = height;
    firstTracks[i] = y + height + Math.max((gap - turns) / 2, HEAD + looped * TRACK);
    y += height + (i < layers.length - 1 ? gap : 0);
  });
  const topOf = (item: Item) =>
    (tops[item.layer] as number) + ((heights[item.layer] as number) - item.height) / 2;

  const routes = chains.map((chain, link): LayeredPoint[] => {
    const points: LayeredPoint[] = [];
    const add = (x: number, at: number) => {
      const one = points.at(-1);
      const two = points.at(-2);
      if (one && one.x === x && one.y === at) return;
      // In one line with the two before it, the middle one is no turn.
      if (one && two && ((one.x === x && two.x === x) || (one.y === at && two.y === at)))
        points.pop();
      points.push({ x, y: at });
    };
    chain.forEach((hop, i) => {
      if (i === 0) add(startOf(hop), topOf(hop.upper) + hop.upper.height);
      if (hop.track >= 0) {
        const at = (firstTracks[hop.upper.layer] as number) + hop.track * TRACK;
        add(startOf(hop), at);
        add(endOf(hop), at);
      }
      if (i === chain.length - 1) add(endOf(hop), topOf(hop.lower));
    });
    return back.has(link) ? points.reverse() : points;
  });
  for (const { link, item, half, out } of loops) {
    const middle = topOf(item) + item.height / 2;
    // One loop round the other, all of them clear of a box's round corners.
    const reach = item.height * (0.12 + 0.23 * ((out - half) / (item.after - half)));
    const side = item.x + half;
    routes[link] = [
      { x: side, y: middle - reach },
      { x: item.x + out, y: middle - reach },
      { x: item.x + out, y: middle + reach },
      { x: side, y: middle + reach },
    ];
  }

  // Those with ports leave and come back on the side where links leave, in front of the first track, the narrower one
  // inside the wider one.
  for (const [item, own] of ported) {
    const side = topOf(item) + item.height;
    own.sort((a, b) => Math.abs(a.end - a.start) - Math.abs(b.end - b.start));
    own.forEach(({ link, start, end }, i) => {
      const out = side + LOOP + i * TRACK;
      routes[link] = [
        { x: item.x + start, y: side },
        { x: item.x + start, y: out },
        { x: item.x + end, y: out },
        { x: item.x + end, y: side },
      ];
      y = Math.max(y, out);
    });
  }

  // Links beside the outermost nodes may reach out further than these.
  const across = [
    ...routes.flatMap((points) => points.map((point) => point.x)),
    ...items.flatMap((item) => [item.x - item.before, item.x + item.after]),
  ];
  const least = across.reduce((a, b) => Math.min(a, b), across[0] ?? 0);
  const most = across.reduce((a, b) => Math.max(a, b), across[0] ?? 0);

  const point = ({ x, y: along }: LayeredPoint): LayeredPoint => {
    if (down) return { x: hundredth(x - least), y: hundredth(along) };
    return { x: hundredth(direction === "left" ? y - along : along), y: hundredth(x - least) };
  };
  const box = (id: string, x: number, along: number, width: number, height: number): LayeredBox => {
    const corner = point({ x, y: direction === "left" ? along + height : along });
    const [w, h] = down ? [width, height] : [height, width];
    return { id, ...corner, width: hundredth(w), height: hundredth(h) };
  };
  return {
    width: hundredth(down ? most - least : y),
    height: hundredth(down ? y : most - least),
    nodes: items.map((item, i) => {
      const half = halves[i] as number;
      return box((nodes[i] as N).id, item.x - half, topOf(item), 2 * half, item.height);
    }),
    routes: routes.map((points) => points.map(point)),
    lanes: lanes
      ? boxes.map(({ id, x, width }, i) => {
          const own = items.filter((item) => item.lane === laneIds[i]);
          const top = own.reduce((min, item) => Math.min(min, topOf(item)), Infinity);
          const end = own.reduce((max, item) => Math.max(max, topOf(item) + item.height), 0);
          return box(id, x, top, width, end - top);
        })
      : [],
  };
}
