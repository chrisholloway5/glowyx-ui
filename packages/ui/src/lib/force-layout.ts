/** A node as the layout needs it. More fields do no harm, so a chart passes its own nodes. */
export interface ForceNode {
  id: string;
  group?: string | null | undefined;
}

/**
 * A link by its two ends: their ids, or their places in `nodes`. A link to an unknown node, to itself or given twice
 * changes nothing.
 */
export interface ForceLink {
  source: string | number;
  target: string | number;
}

/** Where the middle of a node stands, from the box's top left corner. */
export interface ForcePosition {
  id: string;
  x: number;
  y: number;
}

export interface ForceLayoutOptions<N extends ForceNode = ForceNode> {
  /** The box everything stays in. Default 640. */
  width?: number | undefined;
  /** Default 400. */
  height?: number | undefined;
  /** A node's radius, or one for all. No two nodes overlap while the box has room for them. Default 6. */
  radius?: number | ((node: N) => number) | undefined;
  /** The free room between two nodes at least. Default 4. */
  gap?: number | undefined;
  /** The length of a link from edge to edge, as far as the box allows. By default it is what fills the box. */
  distance?: number | undefined;
  /** How hard nodes push each other away: 2 is twice as hard. Default 1. */
  charge?: number | undefined;
  /** Gives each `group` a place of its own. Links between groups then only draw the groups together. */
  groups?: boolean | undefined;
  /** An earlier result. Its nodes stay where they were, and new ones settle among them. */
  from?: readonly ForcePosition[] | undefined;
  /** Default 240. Over 250 nodes it takes fewer. */
  steps?: number | undefined;
}

interface Place {
  x: number;
  y: number;
}

interface Body extends Place {
  vx: number;
  vy: number;
  r: number;
  /** The bodies it is linked with, each once. */
  near: Body[];
  held: boolean;
}

/** One square of the quadtree: how many bodies are in it, and the middle of them. */
interface Cell extends Place {
  mass: number;
  size: number;
  body: Body | null;
  kids: (Cell | undefined)[] | null;
}

interface Forces {
  length: number;
  charge: number;
  gap: number;
  steps: number;
  /** The box's width by its height. */
  aspect: number;
}

// Only + - * / and Math.sqrt from here on. The language leaves the last digit of Math.sin, cos and pow to the browser,
// and hundreds of steps make another picture of it: one on the server, another on the screen.

/** The point at a part of the way round, 0 to 1, one away from the middle. */
function around(part: number): Place {
  const way = part * 4;
  const side = Math.floor(way);
  const along = way - side;
  // Round a square on its corner, then out to the circle.
  const x = [1 - along, -along, along - 1, along][side] ?? 1;
  const y = [along, 1 - along, -along, along - 1][side] ?? 0;
  const out = Math.sqrt(x * x + y * y);
  return { x: x / out, y: y / out };
}

/** A number above 0 as given, but no more than `most`, which keeps the sums finite. */
const positive = (value: number | undefined, or: number, most: number) =>
  value !== undefined && value > 0 && value < Number.POSITIVE_INFINITY ? Math.min(value, most) : or;

const clamp = (value: number, min: number, max: number) =>
  min > max ? (min + max) / 2 : Math.min(max, Math.max(min, value));

const round = (value: number) => Math.round(value * 100) / 100;

const newBody = (r: number): Body => ({ x: 0, y: 0, vx: 0, vy: 0, r, near: [], held: false });

function newCell(body: Body, size: number): Cell {
  return { x: body.x, y: body.y, mass: 1, size, body, kids: null };
}

function insert(root: Cell, body: Body, left: number, top: number) {
  let cell = root;
  // Bodies in one spot would divide the square for ever.
  for (let depth = 0; depth < 24; depth++) {
    const middle = left + cell.size / 2;
    const centre = top + cell.size / 2;
    let kids = cell.kids;
    if (!kids) {
      kids = [undefined, undefined, undefined, undefined];
      cell.kids = kids;
      // The one that had the square for itself moves into a quarter of it.
      if (cell.body) {
        kids[(cell.x < middle ? 0 : 1) + (cell.y < centre ? 0 : 2)] = newCell(
          cell.body,
          cell.size / 2,
        );
        cell.body = null;
      }
    }
    cell.mass += 1;
    cell.x += (body.x - cell.x) / cell.mass;
    cell.y += (body.y - cell.y) / cell.mass;
    const place = (body.x < middle ? 0 : 1) + (body.y < centre ? 0 : 2);
    const kid = kids[place];
    if (!kid) {
      kids[place] = newCell(body, cell.size / 2);
      return;
    }
    if (body.x >= middle) left = middle;
    if (body.y >= centre) top = centre;
    cell = kid;
  }
  cell.mass += 1;
}

function quadtree(bodies: readonly Body[]): Cell | null {
  let left = Number.POSITIVE_INFINITY;
  let top = left;
  let right = -left;
  let bottom = -left;
  for (const { x, y } of bodies) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  let root: Cell | null = null;
  for (const body of bodies) {
    if (root) insert(root, body, left, top);
    else root = newCell(body, Math.max(right - left, bottom - top) + 1);
  }
  return root;
}

/** Pushes a body away from all in a cell, taking a far cell as one. */
function repel(cell: Cell, body: Body, strength: number) {
  if (cell.body === body) return;
  const dx = body.x - cell.x;
  const dy = body.y - cell.y;
  const square = dx * dx + dy * dy;
  if (cell.kids && cell.size * cell.size > 1.5 * square) {
    for (const kid of cell.kids) if (kid) repel(kid, body, strength);
    return;
  }
  const push = (strength * cell.mass) / Math.max(1, square);
  body.vx += dx * push;
  body.vy += dy * push;
}

/** Moves bodies apart that are closer than `gap`, and back into the box. Returns whether any two were. */
function separate(bodies: Body[], gap: number, width?: number, height?: number): boolean {
  let close = false;
  const widest = bodies.reduce((most, body) => Math.max(most, body.r), 0);
  bodies.sort((a, b) => a.x - b.x);
  bodies.forEach((a, i) => {
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j] as Body;
      if (b.x - a.x >= a.r + widest + gap) break;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      // Two that were there may be as much closer as rounding their places brought them, or each update moved them.
      const least = a.r + b.r + gap - (a.held && b.held ? 0.03 : 0);
      let square = dx * dx + dy * dy;
      if (square >= least * least) continue;
      close = true;
      if (square < 1e-6) {
        // In one spot there is no way apart, so each pair takes another one.
        dx = 0.01;
        dy = (((i + j) % 7) - 3) * 0.01;
        square = dx * dx + dy * dy;
      }
      const length = Math.sqrt(square);
      // A little too far, or they would come closer for ever and never be there.
      const push = (least - length + 0.01) / length;
      // The small one gives way to the large one, and a new one to one that was there.
      const share =
        a.held === b.held ? (b.r * b.r + 1) / (a.r * a.r + b.r * b.r + 2) : a.held ? 0 : 1;
      a.x -= dx * push * share;
      a.y -= dy * push * share;
      b.x += dx * push * (1 - share);
      b.y += dy * push * (1 - share);
    }
  });
  if (width !== undefined && height !== undefined) {
    for (const body of bodies) {
      body.x = clamp(body.x, body.r, width - body.r);
      body.y = clamp(body.y, body.r, height - body.r);
    }
  }
  return close;
}

/** Lets bodies push and pull until they rest. */
function settle(bodies: readonly Body[], { length, charge, gap, steps, aspect }: Forces) {
  const strength = length * length * 0.12 * charge;
  const order = [...bodies];
  for (let step = 0; step < steps; step++) {
    const heat = (1 - step / steps) * (1 - step / steps);
    for (const a of bodies) {
      for (const b of a.near) {
        const dx = b.x + b.vx - a.x - a.vx;
        const dy = b.y + b.vy - a.y - a.vy;
        const now = Math.sqrt(dx * dx + dy * dy) || 1;
        const least = Math.min(a.near.length, b.near.length);
        const pull = ((now - length - a.r - b.r) / now / least) * heat;
        // Each end sees the link once. The one with more links moves less, so a hub stays in the middle of its own.
        const share = b.near.length / (a.near.length + b.near.length);
        a.vx += dx * pull * share * 0.5;
        a.vy += dy * pull * share * 0.5;
      }
    }
    const root = quadtree(bodies);
    for (const body of bodies) {
      if (root) repel(root, body, strength * heat);
      // A wide box pulls harder up and down, and gets a wide picture.
      body.vx -= (body.x * 0.08 * heat) / aspect;
      body.vy -= body.y * 0.08 * heat * aspect;
      body.x += body.vx;
      body.y += body.vy;
      body.vx *= 0.6;
      body.vy *= 0.6;
    }
    if (step * 4 > steps * 3) separate(order, gap);
  }
}

/** The bodies that hang together, each part from its best linked one outwards. */
function partsOf(bodies: readonly Body[]): Body[][] {
  const reach = (from: Body, seen: Set<Body>) => {
    const part = [from];
    seen.add(from);
    for (const body of part) {
      for (const next of body.near) {
        if (seen.has(next)) continue;
        seen.add(next);
        part.push(next);
      }
    }
    return part;
  };
  const seen = new Set<Body>();
  return bodies.flatMap((body) => {
    if (seen.has(body)) return [];
    const part = reach(body, seen);
    const hub = part.reduce((best, one) => (one.near.length > best.near.length ? one : best));
    return [reach(hub, new Set())];
  });
}

function boundsOf(bodies: readonly Body[]) {
  let left = Number.POSITIVE_INFINITY;
  let top = left;
  let right = -left;
  let bottom = -left;
  for (const { x, y, r } of bodies) {
    left = Math.min(left, x - r);
    right = Math.max(right, x + r);
    top = Math.min(top, y - r);
    bottom = Math.max(bottom, y + r);
  }
  return { left, top, width: right - left, height: bottom - top };
}

function move(bodies: readonly Body[], x: number, y: number) {
  for (const body of bodies) {
    body.x += x;
    body.y += y;
  }
}

/** Puts boxes beside each other, the large ones first, each as high up as it goes. */
function pack(boxes: readonly { width: number; height: number }[], aspect: number) {
  const area = boxes.reduce((sum, box) => sum + box.width * box.height, 0);
  const widest = boxes.reduce((most, box) => Math.max(most, box.width), 0);
  const order = boxes
    .map((box, index) => ({ ...box, index }))
    .sort((a, b) => b.height - a.height || b.width - a.width);
  let best: Place[] = [];
  let bestSize = Number.POSITIVE_INFINITY;
  for (const wider of [1, 1.1, 1.2, 1.35, 1.5, 1.75, 2, 2.5]) {
    const width = Math.max(widest, Math.sqrt(area * aspect) * wider);
    // The lower edge of what stands already, from left to right.
    const edge: Place[] = [{ x: 0, y: 0 }];
    const places: Place[] = [];
    let right = 0;
    let bottom = 0;
    for (const box of order) {
      let place = { x: 0, y: Number.POSITIVE_INFINITY };
      let first = 0;
      for (let i = 0; i < edge.length; i++) {
        const { x } = edge[i] as Place;
        if (x > 0 && x + box.width > width) break;
        let y = 0;
        for (let j = i; j < edge.length; j++) {
          const part = edge[j] as Place;
          if (part.x >= x + box.width) break;
          y = Math.max(y, part.y);
        }
        if (y < place.y) {
          place = { x, y };
          first = i;
        }
      }
      const end = place.x + box.width;
      let next = first;
      while (next + 1 < edge.length && (edge[next + 1] as Place).x <= end) next++;
      const after = { x: end, y: (edge[next] as Place).y };
      edge.splice(first, next - first + 1, { x: place.x, y: place.y + box.height }, after);
      places[box.index] = place;
      right = Math.max(right, end);
      bottom = Math.max(bottom, place.y + box.height);
    }
    const size = Math.max(right / aspect, bottom);
    if (size < bestSize) {
      best = places;
      bestSize = size;
    }
  }
  return best;
}

/** Starts a part as a tree round its first body, each branch in a sector of its own, which leaves little to untangle. */
function fan(part: readonly Body[], length: number) {
  const hub = part[0] as Body;
  const branches = new Map(part.map((body) => [body, [] as Body[]]));
  const seen = new Set([hub]);
  for (const body of part) {
    for (const next of body.near) {
      if (seen.has(next)) continue;
      seen.add(next);
      branches.get(body)?.push(next);
    }
  }
  const leaves = new Map<Body, number>();
  const leavesOf = (body: Body) => leaves.get(body) ?? 1;
  for (const body of [...part].reverse()) {
    const own = branches.get(body) ?? [];
    leaves.set(
      body,
      Math.max(
        1,
        own.reduce((sum, next) => sum + leavesOf(next), 0),
      ),
    );
  }
  // Not the whole circle: two branches right across from each other would never leave their line.
  const sectors = new Map([[hub, { start: 0.25, size: 0.9, out: 0 }]]);
  for (const body of part) {
    const { start, size, out } = sectors.get(body) ?? { start: 0, size: 1, out: 0 };
    const way = around((start + size / 2) % 1);
    body.x = way.x * out;
    body.y = way.y * out;
    let next = start;
    for (const one of branches.get(body) ?? []) {
      const share = (size * leavesOf(one)) / leavesOf(body);
      sectors.set(one, { start: next, size: share, out: out + body.r + length + one.r });
      next += share;
    }
  }
}

/** Settles each part by itself and puts them beside each other. */
function spread(bodies: readonly Body[], forces: Forces) {
  const parts = partsOf(bodies);
  for (const part of parts) {
    fan(part, forces.length);
    if (part.length > 1) settle(part, forces);
  }
  const room = forces.length * 0.6 + forces.gap;
  const boxes = parts.map(boundsOf);
  const places = pack(
    boxes.map((box) => ({ width: box.width + room, height: box.height + room })),
    forces.aspect,
  );
  parts.forEach((part, i) => {
    const box = boxes[i] as (typeof boxes)[number];
    const place = places[i] as Place;
    move(part, place.x - box.left, place.y - box.top);
  });
}

/** Finds a place for each new body among the held ones: beside those it is linked with, else where there is room. */
function join(
  bodies: readonly Body[],
  groupOf: (body: Body) => readonly Body[],
  length: number,
  width: number,
  height: number,
) {
  const placed = bodies.filter((body) => body.held);
  const done = new Set(placed);
  const place = (body: Body) => {
    const near = body.near.filter((one) => done.has(one));
    const beside = near.length > 0 ? near : groupOf(body).filter((one) => done.has(one));
    const middle = {
      x: beside.reduce((sum, one) => sum + one.x / beside.length, 0),
      y: beside.reduce((sum, one) => sum + one.y / beside.length, 0),
    };
    // Links go from edge to edge, so a large node looks for its place further out.
    const reach = beside.reduce((most, one) => Math.max(most, one.r), 0) + body.r;
    // Where a node is so large that no place is free, it still stands with its own.
    body.x = middle.x;
    body.y = middle.y;
    let best = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < 120; i++) {
      // Round the middle in a spiral of up to three links, like the seeds of a sunflower, or all over the box.
      const way = around((i * 0.381966) % 1);
      const out = (Math.sqrt(i / 120) * 3 + 0.2) * length + reach;
      const x = beside.length > 0 ? middle.x + way.x * out : ((i % 15) + 0.5) * (width / 15);
      const y = beside.length > 0 ? middle.y + way.y * out : ((i >> 3) + 0.5) * (height / 15);
      // Twice to the wall, so that a place between two nodes and one at the edge count the same.
      let room = 2 * (Math.min(x, y, width - x, height - y) - body.r);
      if (room < 0) continue;
      for (const one of placed) {
        const dx = one.x - x;
        const dy = one.y - y;
        room = Math.min(room, Math.sqrt(dx * dx + dy * dy) - one.r - body.r);
      }
      const score = beside.length > 0 ? Math.min(room, length) - out / 3 : room;
      if (score <= best) continue;
      best = score;
      body.x = x;
      body.y = y;
    }
    placed.push(body);
    done.add(body);
  };
  // From the held ones outwards, so that a new branch grows away from what it hangs on.
  for (const body of placed) {
    for (const next of body.near) if (!done.has(next)) place(next);
  }
  for (const part of partsOf(bodies.filter((body) => !done.has(body)))) part.forEach(place);
}

/**
 * Places the nodes of a network so that linked ones stand together, none overlap and all are inside the box. It works
 * the whole picture out at once, and the same one on every machine. Returns the nodes' middles in the order of `nodes`.
 */
export function forceLayout<N extends ForceNode>(
  graph: { nodes: readonly N[]; links: readonly ForceLink[] },
  options: ForceLayoutOptions<N> = {},
): ForcePosition[] {
  const { nodes, links } = graph;
  const { radius = 6, groups = false, from = [] } = options;
  const width = positive(options.width, 640, 1e6);
  const height = positive(options.height, 400, 1e6);
  const inside = Math.min(width, height) / 2;
  const byId = new Map<string, Body>();
  const groupOf = new Map<Body, Body>();
  const members = new Map<string, { hull: Body; bodies: Body[] }>();

  const bodies = nodes.map((node) => {
    const body = newBody(positive(typeof radius === "number" ? radius : radius(node), 0, inside));
    if (!byId.has(node.id)) byId.set(node.id, body);
    if (groups) {
      const name = node.group ?? "";
      const group = members.get(name) ?? { hull: newBody(0), bodies: [] };
      members.set(name, group);
      group.bodies.push(body);
      groupOf.set(body, group.hull);
    }
    return body;
  });

  const linked = new Map<Body, Set<Body>>();
  const link = (a: Body | undefined, b: Body | undefined) => {
    if (!a || !b || a === b) return;
    const others = linked.get(a) ?? new Set();
    linked.set(a, others);
    if (others.has(b)) return;
    others.add(b);
    a.near.push(b);
    link(b, a);
  };
  const endOf = (end: string | number) => (typeof end === "number" ? bodies[end] : byId.get(end));
  for (const { source, target } of links) {
    const a = endOf(source);
    const b = endOf(target);
    const hullA = a && groupOf.get(a);
    const hullB = b && groupOf.get(b);
    if (hullA === hullB) link(a, b);
    else link(hullA, hullB);
  }

  const count = Math.max(1, bodies.length);
  const fewer = Math.min(1, 250 / count);
  const forces: Forces = {
    length: positive(
      options.distance,
      Math.min(inside / 2, 0.7 * Math.sqrt((width * height) / count)),
      width + height,
    ),
    charge: positive(options.charge, 1, 100),
    gap: options.gap === 0 ? 0 : positive(options.gap, 4, inside),
    steps: Math.ceil(positive(options.steps, 240, 5000) * fewer),
    // A picture in a very long box needn't be as long, and the pull to its middle would shake it apart.
    aspect: clamp(width / height, 0.25, 4),
  };

  for (const { id, x, y } of from) {
    const body = byId.get(id);
    if (!body || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    body.x = clamp(x, body.r, width - body.r);
    body.y = clamp(y, body.r, height - body.r);
    body.held = true;
  }

  if (bodies.some((body) => body.held)) {
    if (bodies.some((body) => !body.held)) {
      const all = new Map([...members.values()].map((group) => [group.hull, group.bodies]));
      const groupmates = (body: Body) => all.get(groupOf.get(body) as Body) ?? [];
      join(bodies, groupmates, forces.length, width, height);
    }
  } else {
    if (groups) {
      for (const { hull, bodies: own } of members.values()) {
        spread(own, forces);
        const box = boundsOf(own);
        move(own, -box.left - box.width / 2, -box.top - box.height / 2);
        for (const { x, y, r } of own) {
          hull.r = Math.max(hull.r, Math.sqrt(x * x + y * y) + r + forces.length / 3);
        }
      }
      spread(
        [...members.values()].map((group) => group.hull),
        forces,
      );
      for (const { hull, bodies: own } of members.values()) move(own, hull.x, hull.y);
    } else {
      spread(bodies, forces);
    }
    // Into the middle of the box, and larger or smaller until it fills it.
    const box = boundsOf(bodies);
    move(bodies, -box.left - box.width / 2, -box.top - box.height / 2);
    let scale = options.distance === undefined ? 1.5 : 1;
    for (const { x, y, r } of bodies) {
      if (x !== 0) scale = Math.min(scale, (width / 2 - r) / Math.abs(x));
      if (y !== 0) scale = Math.min(scale, (height / 2 - r) / Math.abs(y));
    }
    for (const body of bodies) {
      body.x = width / 2 + body.x * scale;
      body.y = height / 2 + body.y * scale;
    }
  }

  const order = [...bodies];
  for (let pass = 0; pass < 240 * fewer; pass++) {
    if (!separate(order, forces.gap, width, height)) break;
    // The held ones give way too when there is no other way.
    if (pass === 80) for (const body of bodies) body.held = false;
  }
  return bodies.map(({ x, y }, i) => ({ id: (nodes[i] as N).id, x: round(x), y: round(y) }));
}
