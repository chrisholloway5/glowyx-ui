import type { HierarchyMark, HierarchyNode, HierarchyRecord } from "./hierarchy-data.js";

// Only + - * / and Math.sqrt here: every engine gives the same result for those to the last digit, which it needn't for
// Math.hypot or Math.cos. So the server and the browser draw the same picture.

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface PackCirclesOptions {
  /** The space between neighbours, in the unit of the radii. Default 0. */
  gap?: number | undefined;
  /** How many times as wide as high the crowd grows, for a box that isn't square. Default 1: round. */
  aspect?: number | undefined;
}

export interface PackHierarchyOptions {
  /** The width and height of the whole, in px. */
  size: number;
  /** The most space there is between neighbours, and from a circle to the one around it. Default 0. */
  gap?: number | undefined;
  /** How many levels to draw below the node. Default all. */
  levels?: number | undefined;
  /** Circles of one branch that are less wide than this are merged. Default 0: none. */
  least?: number | undefined;
}

/** A circle, with its middle measured from the start and the top of the whole. */
export type PackedCircle<T = HierarchyNode> = HierarchyMark<T> & Circle;

const square = (n: number) => n * n;
const distance = (a: Circle, b: Circle) => Math.sqrt(square(a.x - b.x) + square(a.y - b.y));

/** What counts as touching, for a largest radius of 1. */
const TOUCH = 1e-7;

/** A place in the ring of circles around the crowd. */
interface Link {
  circle: Circle;
  next: Link;
  last: Link;
  /** How far the place between it and the next one is from the middle of the crowd, squared. */
  out: number;
}

/** Moves `circle` to where it touches `a` and `b`, on the outer side of a crowd that has `b` after `a`. */
function touchBoth(circle: Circle, a: Circle, b: Circle): void {
  const apart = distance(a, b);
  const ra = a.r + circle.r;
  const rb = b.r + circle.r;
  // From a towards b, and then off to the side. Two specks can stand on one point, where any side will do.
  const along = apart > 0 ? (square(apart) + square(ra) - square(rb)) / (2 * apart) : 0;
  const aside = Math.sqrt(Math.max(0, square(ra) - square(along)));
  const x = apart > 0 ? (b.x - a.x) / apart : 1;
  const y = apart > 0 ? (b.y - a.y) / apart : 0;
  circle.x = a.x + x * along + y * aside;
  circle.y = a.y + y * along - x * aside;
}

/**
 * Places circles of the given radii side by side without overlaps, in the order of `radii`, around the middle of the
 * smallest circle that holds them all, at 0, 0. The largest go first, equal ones in the order given, so that the big
 * ones stand in the middle. A radius that isn't above 0 takes no place: its circle has a radius of 0, in the middle.
 *
 * The front chain method: each circle goes where two neighbours of the outer ring leave room nearest to the middle.
 */
export function packCircles(
  radii: readonly number[],
  { gap = 0, aspect = 1 }: PackCirclesOptions = {},
): Circle[] {
  const placed: Circle[] = radii.map(() => ({ x: 0, y: 0, r: 0 }));
  const order = radii
    .map((_, index) => index)
    .filter((index) => (radii[index] as number) > 0 && Number.isFinite(radii[index]))
    .sort((a, b) => (radii[b] as number) - (radii[a] as number));
  if (order.length === 0) return placed;

  // In a unit where the largest is 1: squares of very large or very small numbers would be endless or 0.
  const half = Math.max(0, gap) / 2;
  const unit = (radii[order[0] as number] as number) + half;
  const circles = order.map(
    (index): Circle => ({ x: 0, y: 0, r: ((radii[index] as number) + half) / unit }),
  );

  const [first, second, third] = circles as [Circle, Circle?, Circle?];
  if (second) {
    first.x = -second.r;
    second.x = first.r;
  }
  if (second && third) {
    const linkOf = (circle: Circle) => ({ circle }) as Link;
    const join = (from: Link, to: Link) => {
      from.next = to;
      to.last = from;
    };
    const stretch = square(aspect > 0 ? aspect : 1);
    const measure = (link: Link) => {
      const a = link.circle;
      const b = link.next.circle;
      const both = a.r + b.r;
      const x = (a.x * b.r + b.x * a.r) / both;
      const y = (a.y * b.r + b.y * a.r) / both;
      link.out = square(x) / stretch + square(y);
    };
    const overlap = (a: Circle, b: Circle) => a.r + b.r - distance(a, b) > TOUCH;

    touchBoth(third, second, first);
    let a = linkOf(first);
    let b = linkOf(second);
    const c = linkOf(third);
    join(a, b);
    join(b, c);
    join(c, a);
    for (const link of [a, b, c]) measure(link);

    for (let i = 3; i < circles.length; i++) {
      const circle = circles[i] as Circle;
      touchBoth(circle, a.circle, b.circle);
      // Looks both ways round the ring for one that is in the way, the nearer side first. The ring is closed past it,
      // and the circle tries again there. Every try takes links out, so it ends.
      let after = b.next;
      let before = a.last;
      let reachAfter = b.circle.r;
      let reachBefore = a.circle.r;
      let blocked = false;
      do {
        if (reachAfter <= reachBefore) {
          if (overlap(after.circle, circle)) {
            b = after;
            blocked = true;
            break;
          }
          reachAfter += after.circle.r;
          after = after.next;
        } else {
          if (overlap(before.circle, circle)) {
            a = before;
            blocked = true;
            break;
          }
          reachBefore += before.circle.r;
          before = before.last;
        }
      } while (after !== before.next);
      if (blocked) {
        join(a, b);
        i -= 1;
        continue;
      }

      const added = linkOf(circle);
      join(a, added);
      join(added, b);
      // The next one goes where the ring is nearest to the middle.
      measure(a);
      measure(added);
      let best = added;
      for (let at = added.next; at !== added; at = at.next) if (at.out < best.out) best = at;
      a = best;
      b = best.next;
    }
  }

  const around = smallestCircle(circles);
  order.forEach((index, i) => {
    const circle = circles[i] as Circle;
    placed[index] = {
      x: (circle.x - around.x) * unit,
      y: (circle.y - around.y) * unit,
      r: radii[index] as number,
    };
  });
  return placed;
}

const holds = (outer: Circle, inner: Circle) =>
  outer.r - inner.r + TOUCH / 100 >= distance(outer, inner);

/** The smallest circle around two. */
function aroundTwo(a: Circle, b: Circle): Circle {
  const apart = distance(a, b);
  if (a.r >= apart + b.r) return a;
  if (b.r >= apart + a.r) return b;
  const r = (apart + a.r + b.r) / 2;
  const share = (r - a.r) / apart;
  return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, r };
}

/** The circle that touches three from around them, or null where their middles are on one line. */
function aroundThree(a: Circle, b: Circle, c: Circle): Circle | null {
  // From a's middle, with s the distance from there to the middle of the one around. The three equations
  // x² + y² = s², (x - bx)² + (y - by)² = (s + a.r - b.r)² and the same for c give x and y as lines in s.
  const bx = b.x - a.x;
  const by = b.y - a.y;
  const cx = c.x - a.x;
  const cy = c.y - a.y;
  const eb = a.r - b.r;
  const ec = a.r - c.r;
  const cross = bx * cy - cx * by;
  if (cross === 0) return null;
  const kb = (square(bx) + square(by) - square(eb)) / 2;
  const kc = (square(cx) + square(cy) - square(ec)) / 2;
  const x0 = (kb * cy - kc * by) / cross;
  const xs = (ec * by - eb * cy) / cross;
  const y0 = (kc * bx - kb * cx) / cross;
  const ys = (eb * cx - ec * bx) / cross;
  const p = square(xs) + square(ys) - 1;
  const q = x0 * xs + y0 * ys;
  const w = square(x0) + square(y0);
  const root = Math.sqrt(Math.max(0, q * q - p * w));
  const answers = Math.abs(p) < 1e-12 ? [-w / (2 * q)] : [(-q - root) / p, (-q + root) / p];
  const least = Math.max(0, -eb, -ec) - TOUCH;
  let s = Number.POSITIVE_INFINITY;
  for (const answer of answers) if (answer >= least && answer < s) s = answer;
  if (!Number.isFinite(s)) return null;
  return { x: a.x + x0 + xs * s, y: a.y + y0 + ys * s, r: s + a.r };
}

/** The smallest circle around all of a few, `added` being at its edge. The few are the ones that hold it up. */
function hold(few: readonly Circle[], added: Circle): { around: Circle; few: Circle[] } | null {
  let best: { around: Circle; few: Circle[] } | null = null;
  const offer = (around: Circle | null, by: Circle[]) => {
    if (!around || (best && best.around.r <= around.r)) return;
    if (few.every((circle) => holds(around, circle)) && holds(around, added)) {
      best = { around, few: by };
    }
  };
  offer(added, [added]);
  few.forEach((a, i) => {
    offer(aroundTwo(a, added), [a, added]);
    for (const b of few.slice(i + 1)) offer(aroundThree(a, b, added), [a, b, added]);
  });
  return best;
}

/** The smallest circle around all the others. Without any, a point at 0, 0. */
export function smallestCircle(circles: readonly Circle[]): Circle {
  const [first] = circles;
  if (!first) return { x: 0, y: 0, r: 0 };
  let left = first.x;
  let right = first.x;
  let top = first.y;
  let bottom = first.y;
  for (const { x, y, r } of circles) {
    left = Math.min(left, x - r);
    right = Math.max(right, x + r);
    top = Math.min(top, y - r);
    bottom = Math.max(bottom, y + r);
  }
  const unit = Math.max(right - left, bottom - top);
  if (!(unit > 0)) return { x: first.x, y: first.y, r: 0 };
  const middle = { x: left + (right - left) / 2, y: top + (bottom - top) / 2, r: 0 };

  // The ones furthest out are the likeliest to hold it up, so the search meets them first and rarely starts again.
  const reach = (circle: Circle) => distance(circle, { x: 0, y: 0, r: 0 }) + circle.r;
  const outer = circles
    .map(({ x, y, r }) => ({ x: (x - middle.x) / unit, y: (y - middle.y) / unit, r: r / unit }))
    .sort((a, b) => reach(b) - reach(a));

  let around = outer[0] as Circle;
  let few = [around];
  for (let i = 0; i < outer.length; i++) {
    const circle = outer[i] as Circle;
    if (holds(around, circle)) continue;
    const held = hold(few, circle);
    // It grows each time but for the last digits of a number: there it is as good as it gets.
    if (!held || held.around.r <= around.r) break;
    around = held.around;
    few = held.few;
    i = -1;
  }
  let r = 0;
  for (const circle of outer) r = Math.max(r, distance(around, circle) + circle.r);
  return { x: middle.x + around.x * unit, y: middle.y + around.y * unit, r: r * unit };
}

/** A circle on its way: its middle is measured from the middle of the one around it. */
interface Bubble<T> {
  mark: HierarchyMark<T>;
  parent: Bubble<T> | null;
  inside: Bubble<T>[];
  x: number;
  y: number;
  r: number;
}

/**
 * Packs a branch into a circle as wide as `size`: a circle for every node, with its children's circles inside. The area
 * of those without children follows their value; the ones around them are only as large as they must be. Parents come
 * before their children, the first is the node itself at level 0, and siblings go from large to small, equal ones in the
 * order of the records and merged ones last. Nodes without a value have no circle, and what a branch has beyond its children shows only in
 * its value.
 */
export function packHierarchy<T>(
  node: HierarchyRecord<T>,
  { size, gap = 0, levels = Number.POSITIVE_INFINITY, least = 0 }: PackHierarchyOptions,
): PackedCircle<T>[] {
  if (!(size > 0 && node.value > 0)) return [];
  const bubbleOf = (mark: HierarchyMark<T>, parent: Bubble<T> | null): Bubble<T> => ({
    mark,
    parent,
    inside: [],
    x: 0,
    y: 0,
    r: 0,
  });
  const markOf = (record: HierarchyRecord<T>, level: number): HierarchyMark<T> => ({
    id: record.id,
    value: record.value,
    level,
    parent: record.parent,
    open: false,
    node: record,
    merged: null,
  });

  const top = bubbleOf(markOf(node, 0), null);
  // Parents before their children, and largest first.
  const list = (): Bubble<T>[] => {
    const all: Bubble<T>[] = [];
    const waiting = [top];
    for (let bubble = waiting.pop(); bubble; bubble = waiting.pop()) {
      all.push(bubble);
      for (let i = bubble.inside.length - 1; i >= 0; i--) {
        waiting.push(bubble.inside[i] as Bubble<T>);
      }
    }
    return all;
  };
  const waiting = [top];
  for (let bubble = waiting.pop(); bubble; bubble = waiting.pop()) {
    const { mark } = bubble;
    if (!mark.node || !(mark.level < levels)) continue;
    const shown = mark.node.children.filter((child) => child.value > 0);
    shown.sort((a, b) => b.value - a.value);
    for (const child of shown) {
      const inside = bubbleOf(markOf(child, mark.level + 1), bubble);
      bubble.inside.push(inside);
      waiting.push(inside);
    }
  }

  // Places all of them in a unit of their own, with that much space between them, and gives the radius of the whole.
  const pack = (bubbles: readonly Bubble<T>[], space: number): number => {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const bubble = bubbles[i] as Bubble<T>;
      if (bubble.inside.length === 0) {
        bubble.r = Math.sqrt(bubble.mark.value / node.value);
        continue;
      }
      const circles = packCircles(
        bubble.inside.map(({ r }) => r),
        { gap: space },
      );
      bubble.inside.forEach((inside, k) => {
        const { x, y } = circles[k] as Circle;
        inside.x = x;
        inside.y = y;
      });
      bubble.r = space + Math.max(...circles.map((c) => Math.sqrt(c.x * c.x + c.y * c.y) + c.r));
    }
    return top.r;
  };

  let bubbles = list();
  let scale = 1;
  for (;;) {
    // The gap is in px, and how many px the unit has shows only once all is packed: without gaps first, and then with
    // as much as that size asks for. Gaps make the whole larger, so they end up a little under what was asked.
    const alone = pack(bubbles, 0);
    const wanted = Math.max(0, gap);
    const whole = wanted > 0 ? pack(bubbles, (wanted * alone) / (size / 2)) : alone;
    scale = size / 2 / whole;

    let merges = false;
    for (const bubble of bubbles) {
      const small = bubble.inside.filter((inside) => 2 * inside.r * scale < least);
      const record = bubble.mark.node;
      // Merging changes the scale, so a second round may find more. They join the circle merged before, whatever size
      // that has: a branch has one at most.
      const before = bubble.inside.find(({ mark }) => mark.merged);
      if (before && small.length > 0 && !small.includes(before)) small.push(before);
      if (small.length < 2 || !record) continue;
      merges = true;
      if (small.length === bubble.inside.length && bubble.parent) {
        // A branch that could say no more than how many it holds says its own name instead.
        bubble.inside = [];
        continue;
      }
      const merged = small
        .flatMap(({ mark }) => mark.merged ?? [mark.node as HierarchyRecord<T>])
        .sort((a, b) => b.value - a.value);
      const value = Math.min(
        record.value,
        merged.reduce((sum, { value }) => sum + value, 0),
      );
      const rest = bubbleOf(
        {
          id: `${record.id}//rest`,
          value,
          level: bubble.mark.level + 1,
          parent: record,
          open: false,
          node: null,
          merged,
        },
        bubble,
      );
      bubble.inside = [...bubble.inside.filter((inside) => !small.includes(inside)), rest];
    }
    if (!merges) break;
    bubbles = list();
  }

  top.x = size / 2;
  top.y = size / 2;
  top.r = size / 2;
  return bubbles.map((bubble): PackedCircle<T> => {
    const { parent } = bubble;
    if (parent) {
      bubble.x = parent.x + bubble.x * scale;
      bubble.y = parent.y + bubble.y * scale;
      bubble.r *= scale;
    }
    return {
      ...bubble.mark,
      x: bubble.x,
      y: bubble.y,
      r: bubble.r,
      open: bubble.inside.length > 0,
    };
  });
}
