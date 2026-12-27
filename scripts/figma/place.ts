/**
 * The second half of the way from a page to layers: lays a draft out with Figma's auto layout. Where
 * things lie decides, not how the sheet got them there: a flex row, a grid of one line and words beside
 * an icon are all a row. The sheet is asked only for what a place can't say: whether a width was set,
 * follows from the content, or takes what room there is.
 *
 * Whatever comes out is tried in the stand-in (scripts/figma/try.ts). A frame whose children would lie
 * elsewhere there keeps them where they are instead, without auto layout.
 */
import type {
  Hold,
  KitFrame,
  KitLayout,
  KitNode,
  KitPaint,
  KitRect,
  KitShadow,
  KitStroke,
  KitText,
  Sizing,
} from "../../apps/figma/src/kit.ts";
import { layersOf, type Patch } from "./backgrounds.ts";
import type { ArtDraft, Axis, BoxDraft, Draft, Drafter, Said, TextDraft } from "./draft.ts";
import { isPane, union } from "./draft.ts";
import { type Mask, maskLayer } from "./masks.ts";
import { Order, wrapped } from "./order.ts";
import type { Rect } from "./page/read.ts";
import type { Look } from "./paints.ts";
import { cast, dent } from "./shadows.ts";

/** Less than anybody sees, and more than rounding makes. */
const NEAR = 0.6;
/** A corner that is always round. */
const ROUND = 9999;
const near = (a: number, b: number, off = NEAR) => Math.abs(a - b) <= off;
const round = (x: number) => Math.round(x * 100) / 100 + 0;

const start = (box: Rect, axis: Axis) => box[axis];
const size = (box: Rect, axis: Axis) => box[axis === 0 ? 2 : 3];
const end = (box: Rect, axis: Axis) => start(box, axis) + size(box, axis);

/** Several things that belong together: a line of a grid, or what is closer to one another than to the rest. */
interface Group {
  is: "group";
  name: string;
  box: Rect;
  said: readonly [Said, Said];
  grows: boolean;
  pushed: readonly [boolean, boolean, boolean, boolean];
  loose?: undefined;
  opacity: number;
  row: Row;
}
type Item = Draft | Group;

/** What a frame does with its children: a row or a column of them. */
interface Row {
  axis: Axis;
  gap: number;
  gapVariable?: string;
  main: KitLayout["main"];
  /** Room before the first and after the last, beyond the padding. Below 0 for what is pulled into the padding. */
  before: number;
  after: number;
  /** Whether room is left over, so that nothing in it can be there to fill the room. */
  open: boolean;
  items: Item[];
}

interface Hints {
  axis?: Axis;
  /** The gap the sheet asks for. */
  gap: number;
  gapVariable?: string;
  /** Whether what is left over is put between the children. */
  between: boolean;
  /** Whether the children share the room, as the cells of a grid do. */
  cells: boolean;
}

/** The way along which things lie one behind the other, if there is one. */
function wayOf(items: readonly Item[], wanted?: Axis): Axis | undefined {
  if (items.length < 2) return wanted ?? 0;
  const follows = (axis: Axis) => {
    const sorted = [...items].sort((a, b) => start(a.box, axis) - start(b.box, axis));
    return sorted.every((item, at) => {
      const before = sorted[at - 1];
      // The sheet may pull things over one another, such as a pile of pictures.
      const slack = axis === wanted ? size(item.box, axis) : 0;
      return !before || start(item.box, axis) >= end(before.box, axis) - NEAR - slack;
    });
  };
  const ways = ([wanted, 1, 0] as const).filter((axis) => axis !== undefined);
  return ways.find(follows);
}

/** Lines of things that lie beside one another. */
function linesOf(items: readonly Item[]): Item[][] | undefined {
  const sorted = [...items].sort((a, b) => start(a.box, 1) - start(b.box, 1));
  const lines: { items: Item[]; bottom: number }[] = [];
  for (const item of sorted) {
    const line = lines.at(-1);
    if (line && start(item.box, 1) < line.bottom - NEAR) {
      line.items.push(item);
      line.bottom = Math.max(line.bottom, end(item.box, 1));
    } else lines.push({ items: [item], bottom: end(item.box, 1) });
  }
  if (lines.length < 2 || lines.some(({ items }) => wayOf(items, 0) !== 0)) return undefined;
  return lines.map(({ items }) => items);
}

function groupOf(items: Item[], row: Row, name: string): Group {
  return {
    is: "group",
    name,
    box: union(items.map(({ box }) => box)),
    said: ["auto", "auto"],
    grows: items.some(({ grows }) => grows),
    pushed: [
      items[0]?.pushed[0] ?? false,
      items.at(-1)?.pushed[1] ?? false,
      items.at(-1)?.pushed[2] ?? false,
      items[0]?.pushed[3] ?? false,
    ],
    opacity: 1,
    row,
  };
}

/** Puts things in a row, or gives up when they lie across one another. */
function rowOf(items: readonly Item[], hints: Hints, room: Rect): Row | undefined {
  const axis = wayOf(items, hints.axis);
  if (axis === undefined) {
    const lines = linesOf(items);
    if (!lines) return undefined;
    const groups = lines.map((line): Item => {
      const [only] = line;
      if (line.length === 1 && only) return only;
      const row = rowOf(line, { ...hints, axis: 0 }, union(line.map(({ box }) => box))) as Row;
      return groupOf(line, row, "row");
    });
    return rowOf(groups, { ...hints, axis: 1 }, room);
  }
  const sorted = [...items].sort((a, b) => start(a.box, axis) - start(b.box, axis));
  const gapsOf = (list: readonly Item[]) =>
    list.slice(1).map((item, at) => start(item.box, axis) - end((list[at] as Item).box, axis));
  const same = (gaps: readonly number[]) =>
    gaps.every((gap) => near(gap, gaps[0] ?? 0, 0.3)) || gaps.every((gap) => near(gap, hints.gap));

  let list = sorted;
  let gaps = gapsOf(list);
  if (!same(gaps)) {
    // Unequal gaps: what is closer together becomes a group of its own, until the gaps are equal.
    const most = Math.max(...gaps);
    const parts: Item[][] = [[]];
    list.forEach((item, at) => {
      if (at > 0 && near(gaps[at - 1] ?? 0, most, 0.3)) parts.push([]);
      parts.at(-1)?.push(item);
    });
    list = parts.map((part) => {
      const [only] = part;
      if (part.length === 1 && only) return only;
      const row = rowOf(part, { ...hints, axis }, union(part.map(({ box }) => box))) as Row;
      return groupOf(part, row, "group");
    });
    gaps = gapsOf(list);
  }
  const gap = gaps.length > 0 ? gaps.reduce((sum, each) => sum + each, 0) / gaps.length : hints.gap;
  const [first, last] = [list[0], list.at(-1)];
  const before = first ? start(first.box, axis) - start(room, axis) : 0;
  const after = last ? end(room, axis) - end(last.box, axis) : 0;
  /** A word that would take more room than its letters if it might. */
  const isIdle = (item: Item) =>
    item.is === "text" && item.grows && axis === 0 && near(item.ink[2], item.box[2]);
  const stretched =
    list.length > 1 &&
    near(before, 0) &&
    near(after, 0) &&
    gap > hints.gap + NEAR &&
    (hints.between ||
      list.some(isIdle) ||
      list.some(({ pushed }, at) =>
        axis === 0
          ? (at > 0 && pushed[3]) || (at < list.length - 1 && pushed[1])
          : (at > 0 && pushed[0]) || (at < list.length - 1 && pushed[2]),
      ));
  const row = { axis, items: list };
  if (stretched)
    return { ...row, gap: hints.gap, main: "SPACE_BETWEEN", before: 0, after: 0, open: true };
  const asked = near(gap, hints.gap) && list.length > 1;
  const spacing = {
    gap: asked ? hints.gap : gap,
    ...(asked && hints.gapVariable && { gapVariable: hints.gapVariable }),
  };
  if (before > NEAR && near(before, after, 1))
    return { ...row, ...spacing, main: "CENTER", before: 0, after: 0, open: true };
  const fills = list.some(({ grows, said }) => grows || said[axis] === "full");
  if (before > NEAR && near(after, 0) && !fills)
    return { ...row, ...spacing, main: "MAX", before: 0, after: 0, open: true };
  const exact = (off: number) => (near(off, 0) ? 0 : off);
  const ends = { before: exact(before), after: exact(after), open: after > NEAR };
  return { ...row, ...spacing, main: "MIN", ...ends };
}

/** Whether something of a layer shows outside the frame it is in: itself, what it holds, a line around it or its shadow. */
function pokesOut(node: KitNode, width: number, height: number, dx = 0, dy = 0): boolean {
  if (node.kind === "frame" && !node.clips) {
    const [x, y] = [dx + node.x, dy + node.y];
    if (node.children.some((child) => pokesOut(child, width, height, x, y))) return true;
  }
  const line =
    "stroke" in node && node.stroke?.align === "OUTSIDE" ? Number(node.stroke.weight) : 0;
  const shadows = [...(("shadows" in node && node.shadows) || []), ...(node.drops ?? [])];
  const reach = (side: "x" | "y", way: 1 | -1) =>
    Math.max(
      line,
      node.blur ?? 0,
      ...shadows.map((one) => (one.inner ? 0 : one.blur + one.spread + way * one[side])),
    );
  return (
    dx + node.x - reach("x", -1) < -0.5 ||
    dy + node.y - reach("y", -1) < -0.5 ||
    dx + node.x + node.width + reach("x", 1) > width + 0.5 ||
    dy + node.y + node.height + reach("y", 1) > height + 0.5
  );
}

/** The same in a frame that cuts nothing off, where it does: in Figma no mask hides a frame that does. */
function uncut(node: KitNode): KitNode {
  if (node.kind !== "frame" || !node.clips) return node;
  const { name, x, y, width, height, loose, hold } = node;
  return {
    ...{ kind: "frame", name, x, y, width, height, across: "FIXED", down: "FIXED" },
    ...(loose && { loose }),
    ...(hold && { hold }),
    children: [{ ...node, name: "content", x: 0, y: 0, hold: ["STRETCH", "STRETCH"] }],
  };
}

const NO_CORNERS = [0, 0, 0, 0] as const;

/** Whether anything is painted in a layer or on it. */
const isPainted = (node: KitNode): boolean =>
  node.kind === "text" ||
  (node.fills?.length ?? 0) > 0 ||
  node.stroke !== undefined ||
  (node.kind === "frame" && node.children.some(isPainted));

/** Whether a round corner of a frame cuts something off that is painted in it: a picture, a bar along its edge. */
function rounded(
  node: KitNode,
  [width, height]: readonly [number, number],
  corners: readonly number[],
  dx = 0,
  dy = 0,
): boolean {
  if (node.kind === "text") return false;
  const [x, y] = [dx + node.x, dy + node.y];
  if (node.kind === "frame" && !node.clips) {
    if (node.children.some((child) => rounded(child, [width, height], corners, x, y))) return true;
  }
  const painted =
    (node.fills?.length ?? 0) > 0 ||
    (node.kind !== "vector" && node.stroke) ||
    // What it cuts off at its own edge goes as far as that.
    (node.kind === "frame" && node.clips && isPainted(node));
  if (!painted) return false;
  const own = node.kind === "vector" ? NO_CORNERS : (node.radius ?? NO_CORNERS);
  const [right, bottom] = [width - x - node.width, height - y - node.height];
  const off = [
    [x, y],
    [right, y],
    [right, bottom],
    [x, bottom],
  ] as const;
  return off.some(([across, down], at) => {
    const corner = Math.min(corners[at] ?? 0, width / 2, height / 2);
    // Where its own corner is as round as the frame's, it lies inside.
    const bend = Math.min(own[at] ?? 0, node.width / 2, node.height / 2, corner);
    const left = [across, down].map((side) => Math.max(0, corner - side - bend));
    return Math.hypot(...left) + bend > corner + 0.3;
  });
}

const isFlex = (look: Look) => /flex/.test(look.of("display"));
const isGrid = (look: Look) => /grid/.test(look.of("display"));
/** A row of a table or a group of them. They have lines only where those of the cells are shared. */
const isRow = (look: Look) => /^table-(row|header|footer)/.test(look.of("display"));

/** Whether something in a row of a table has a ground of its own. */
const hasGround = (kids: readonly Draft[]): boolean =>
  kids.some(
    (kid) =>
      kid.is === "box" &&
      ((!isPane(kid) && (kid.look.colour("background-color")?.color[3] ?? 0) > 0) ||
        hasGround(kid.kids)),
  );

/** The lines of a box as a layer over what is in it. */
function over(
  stroke: KitStroke,
  bound: Record<string, string>,
  [width, height]: readonly [number, number],
): KitRect {
  const own = Object.entries(bound).filter(([field]) => field.startsWith("stroke"));
  for (const [field] of own) delete bound[field];
  return {
    ...{ kind: "rect", name: "line", x: 0, y: 0, width: round(width), height: round(height) },
    ...{ across: "FIXED", down: "FIXED", loose: true, hold: ["STRETCH", "STRETCH"], stroke },
    ...(own.length > 0 && { bound: Object.fromEntries(own) }),
  };
}

function hintsOf(look: Look): Hints {
  if (!isFlex(look) && !isGrid(look)) return { gap: 0, between: false, cells: false };
  const axis: Axis | undefined = isGrid(look)
    ? undefined
    : look.of("flex-direction").startsWith("column")
      ? 1
      : 0;
  const name = axis === 0 ? "column-gap" : "row-gap";
  const gapVariable = look.length(name);
  return {
    ...(axis !== undefined && { axis }),
    gap: look.px(name),
    ...(gapVariable && { gapVariable }),
    between: look.of("justify-content") === "space-between",
    cells: isGrid(look),
  };
}

export class Placer {
  readonly #drafter: Drafter;
  readonly #odd: (what: string) => void;
  /** What each thing would be as wide or as high as, if only its content counted. */
  readonly #natural = new Map<Item, readonly [number | null, number | null]>();
  readonly #rows = new Map<BoxDraft, Row | undefined>();
  readonly #order: Order;
  /** How many things come before each in the element it is in. */
  readonly #turns = new Map<Draft, number>();

  constructor(drafter: Drafter, odd: (what: string) => void) {
    this.#drafter = drafter;
    this.#odd = odd;
    this.#order = new Order(
      (draft) =>
        draft.is !== "box" ||
        (!isPane(draft) && (draft.image !== undefined || drafter.paints(draft.look, draft.box))),
    );
  }

  #flow(box: BoxDraft): Draft[] {
    return box.kids.filter(({ loose }) => !loose);
  }

  /** Whether one thing is painted over another. Nothing when they don't lie over one another. */
  #covers(one: Draft, other: Draft): boolean | undefined {
    const first = (this.#turns.get(one) ?? 0) < (this.#turns.get(other) ?? 0);
    const above = first ? this.#order.above(one, other) : this.#order.above(other, one);
    return above === undefined ? undefined : (above === "first") === first;
  }

  /** Whether the earlier things of a row cover the later ones, and never the other way round. */
  #firstOnTop(items: readonly Item[]): boolean {
    const under = (item: Item): Draft[] =>
      item.is === "group" ? item.row.items.flatMap(under) : [item];
    const lists = items.map(under);
    let found = false;
    for (const [at, list] of lists.entries())
      for (const later of lists.slice(at + 1))
        for (const one of list)
          for (const other of later) {
            const covers = this.#covers(one, other);
            if (covers === false) return false;
            found ||= covers === true;
          }
    return found;
  }

  #row(box: BoxDraft): Row | undefined {
    if (isPane(box)) return undefined;
    if (!this.#rows.has(box)) {
      for (const [at, kid] of box.kids.entries()) this.#turns.set(kid, at);
      const items = this.#flow(box);
      const room = this.#drafter.room(box.look, box.box);
      const row = items.length > 0 ? rowOf(items, hintsOf(box.look), room) : undefined;
      const has = (name: "top" | "right" | "bottom" | "left") => box.look.px(`padding-${name}`);
      const [first, last] =
        row?.axis === 1 ? [has("top"), has("bottom")] : [has("left"), has("right")];
      // One that is scrolled begins before its frame does, and no layout of Figma's does that.
      const fits = row && row.before + first > -NEAR;
      // What goes on beyond the end needs no padding there.
      if (row && row.after + last < -NEAR) row.after = 0;
      this.#rows.set(box, fits ? row : undefined);
    }
    return this.#rows.get(box);
  }

  /** The size that the content alone gives, or null when something else has to give it. */
  #content(item: Item): readonly [number | null, number | null] {
    const known = this.#natural.get(item);
    if (known) return known;
    let found: readonly [number | null, number | null];
    if (item.is === "text") {
      found = [item.lines === 1 && !item.cut ? item.ink[2] : null, item.ink[3]];
    } else if (item.is === "art") {
      found = [item.box[2], item.box[3]];
    } else {
      const row = item.is === "group" ? item.row : this.#row(item);
      if (!row) found = [item.box[2], item.box[3]];
      else {
        const edges = [0, 1].map((axis) =>
          item.is === "group"
            ? 0
            : size(item.box, axis as Axis) -
              size(this.#drafter.room(item.look, item.box), axis as Axis),
        );
        const along = ([0, 1] as const).map((axis): number | null => {
          const own = row.items.map((child) => this.#own(child, axis));
          const edge = edges[axis] ?? 0;
          if (axis === row.axis) {
            if (row.main === "SPACE_BETWEEN" || own.includes(null)) return null;
            const sum = (own as number[]).reduce((all, each) => all + each, 0);
            const ends = row.before + Math.min(0, row.after);
            return edge + ends + sum + row.gap * (row.items.length - 1);
          }
          const known = own.filter((each) => each !== null);
          return known.length === 0 ? null : edge + Math.max(...known);
        });
        found = [along[0] ?? null, along[1] ?? null];
      }
    }
    this.#natural.set(item, found);
    return found;
  }

  /** What an item gives its parent to hug: a set size as it is, else the size of its content. */
  #own(item: Item, axis: Axis): number | null {
    if (item.said[axis] === "set") return size(item.box, axis);
    return this.#content(item)[axis];
  }

  /** Whether a frame is just as large as its content makes it. */
  hugs(item: Item, axis: Axis): boolean {
    if (item.said[axis] === "set" || item.is === "art") return false;
    if (item.is === "box" && !this.#row(item)) return false;
    const content = this.#content(item)[axis];
    // Half a pixel in each of many rows would put the last one elsewhere.
    return content !== null && near(content, size(item.box, axis), 0.25);
  }

  /** Whether something in a frame takes all the room there is, one way or the other. */
  #stretches(item: Item, axis: Axis): boolean {
    const row = item.is === "group" ? item.row : item.is === "box" ? this.#row(item) : undefined;
    if (!row || axis === row.axis) return false;
    const room = item.is === "box" ? this.#drafter.room(item.look, item.box) : item.box;
    return row.items.some(
      (child) =>
        child.is !== "text" &&
        child.said[axis] !== "set" &&
        near(size(child.box, axis), size(room, axis)) &&
        (!this.hugs(child, axis) || this.#stretches(child, axis)),
    );
  }

  /**
   * How a frame that nothing stretches gets its length. In Figma a frame can't take its size from its
   * children while they take theirs from it, as CSS lets them: a menu is as wide as its longest line,
   * and all lines as wide as the menu. Such a frame gets the size it had, and its children fill it.
   */
  #alone(item: Item, axis: Axis): Sizing {
    return this.hugs(item, axis) && !this.#stretches(item, axis) ? "HUG" : "FIXED";
  }

  /**
   * Takes a wrapper apart of which some things lie under a neighbour and others over it, as those do that
   * pass before and behind something in the middle: as one layer they would all be on one side.
   */
  #opened(draft: BoxDraft): BoxDraft {
    const kids = draft.kids.map((kid) => (kid.is === "box" ? this.#opened(kid) : kid));
    const opens = (kid: Draft): kid is BoxDraft =>
      kid.is === "box" &&
      kid.loose === true &&
      kid.stack?.closed !== true &&
      !kid.cuts &&
      kid.look.of("overflow-x") === "visible" &&
      !this.#drafter.paints(kid.look, kid.box) &&
      kids.some((other) => other !== kid && this.#order.encloses(kid, other));
    return {
      ...draft,
      kids: kids.flatMap((kid): Draft[] =>
        opens(kid)
          ? kid.kids.map((one) => {
              const stack = kid.stack ? wrapped(kid.stack, one.stack) : one.stack;
              return { ...one, loose: true, ...(stack && { stack }) };
            })
          : [kid],
      ),
    };
  }

  /** The outermost frame of a component. */
  root(whole: BoxDraft): KitFrame {
    const draft = this.#opened(whole);
    const sizing = ([0, 1] as const).map((axis) => this.#alone(draft, axis));
    const box = this.#box(draft, sizing as [Sizing, Sizing], draft.box);
    if (box.kind === "frame") return box;
    // A component is a frame, also when it is only a line or a plate. A frame has to cut for a wider shadow.
    const isWide = box.shadows?.some(({ spread }) => spread !== 0);
    return { ...box, kind: "frame", ...(isWide && { clips: true }), children: [] };
  }

  #node(item: Item, sizing: readonly [Sizing, Sizing], from: Rect): KitNode[] {
    if (item.is === "text") return [this.#text(item, sizing, from)];
    if (item.is === "art") return [this.#art(item, sizing, from)];
    if (item.is === "group") return [this.#group(item, sizing, from)];
    return [this.#box(item, sizing, from)];
  }

  #base(
    item: Pick<Draft, "name" | "box" | "opacity" | "drops" | "blur">,
    sizing: readonly [Sizing, Sizing],
    from: Rect,
  ) {
    const [x, y, width, height] = item.box;
    return {
      name: item.name,
      x: round(x - from[0]),
      y: round(y - from[1]),
      width: round(width),
      height: round(height),
      across: sizing[0],
      down: sizing[1],
      ...(item.opacity < 0.999 && { opacity: round(item.opacity) }),
      ...(item.drops && { drops: item.drops }),
      ...(item.blur && { blur: round(item.blur) }),
    };
  }

  #text(item: TextDraft, sizing: readonly [Sizing, Sizing], from: Rect): KitText {
    const { runs, align, lines, cut, wrap, stroke } = item;
    return {
      kind: "text",
      ...this.#base({ ...item, box: sizing[0] === "HUG" ? item.ink : item.box }, sizing, from),
      runs,
      lines,
      ...(align && { align }),
      ...(cut && { cut }),
      ...(stroke && { stroke }),
      ...(wrap && sizing[0] !== "HUG" && { wrap }),
    };
  }

  #art(item: ArtDraft, sizing: readonly [Sizing, Sizing], from: Rect): KitFrame {
    const [left, top, width, height] = item.box;
    const children = item.parts.flatMap((part): KitNode[] => {
      if ("kind" in part) {
        const hold = ["SCALE", "SCALE"] as const;
        const { x, y } = part;
        return [
          {
            ...part,
            x: round(x),
            y: round(y),
            width: round(part.width),
            height: round(part.height),
            hold,
          },
        ];
      }
      if (part.is === "text") return [this.#text(part, ["HUG", "HUG"], item.box)];
      return this.#node(part, ["FIXED", "FIXED"], item.box);
    });
    const inside = children.every(
      (child) =>
        child.x > -1 &&
        child.y > -1 &&
        child.x + child.width < width + 1 &&
        child.y + child.height < height + 1,
    );
    return {
      kind: "frame",
      ...this.#base({ ...item, box: [left, top, width, height] }, sizing, from),
      ...(!inside && item.look?.of("overflow-x") !== "visible" && { clips: true as const }),
      children,
    };
  }

  /** How a child gets its length along one side of its parent. */
  #sizing(item: Item, axis: Axis, row: Row, parent: Sizing, room: Rect): Sizing {
    if (item.is === "text" && axis === 1) return "HUG";
    if (item.said[axis] === "set") return "FIXED";
    const main = axis === row.axis;
    const spans =
      near(start(item.box, axis), start(room, axis)) &&
      near(end(item.box, axis), end(room, axis)) &&
      near(size(item.box, axis), size(room, axis));
    const hugs =
      item.is === "text"
        ? item.lines === 1 && !item.cut && (!main || near(item.ink[2], item.box[2]))
        : this.#alone(item, axis) === "HUG";
    if (main) {
      const wants = !row.open && (item.grows || item.said[axis] === "full");
      if (wants && parent !== "HUG") return "FILL";
      return hugs ? "HUG" : "FIXED";
    }
    // As large as its content and as large as the room: what the sheet stretches goes on filling it.
    if (spans && parent !== "HUG") return "FILL";
    return hugs ? "HUG" : "FIXED";
  }

  #children(row: Row, sizing: readonly [Sizing, Sizing], room: Rect, from: Rect) {
    const { axis, items } = row;
    const across = (1 - axis) as Axis;
    const parent = (which: Axis) => sizing[which];
    const chosen = items.map((item) => {
      const both = ([0, 1] as const).map((which) =>
        this.#sizing(item, which, row, parent(which), room),
      ) as [Sizing, Sizing];
      return { item, both };
    });
    // Those that fill share the room equally in Figma. Where they don't here, they keep their sizes.
    const fill = chosen.filter(({ both }) => both[axis] === "FILL");
    const [first] = fill;
    if (
      first &&
      !fill.every(({ item }) => near(size(item.box, axis), size(first.item.box, axis), 1))
    )
      for (const { item, both } of fill) both[axis] = this.#alone(item, axis);

    const shown = (item: Item, both: readonly [Sizing, Sizing]) =>
      item.is === "text" && both[0] === "HUG" ? item.ink : item.box;
    const free = chosen.filter(({ both }) => both[across] !== "FILL");
    const offs = (box: Rect) => ({
      before: start(box, across) - start(room, across),
      after: end(room, across) - end(box, across),
    });
    const fits: Record<KitLayout["cross"], (box: Rect) => boolean> = {
      MIN: (box) => near(offs(box).before, 0),
      CENTER: (box) => near(offs(box).before, offs(box).after, 1.05),
      MAX: (box) => near(offs(box).after, 0),
    };
    const score = (cross: KitLayout["cross"]) =>
      free.filter(({ item, both }) => fits[cross](shown(item, both))).length;
    const [cross] = (["MIN", "CENTER", "MAX"] as const)
      .map((cross) => [cross, score(cross)] as const)
      .sort((a, b) => b[1] - a[1])[0] as [KitLayout["cross"], number];
    const children = chosen.flatMap(({ item, both }) => {
      const box = shown(item, both);
      if (both[across] === "FILL" || fits[cross](box)) return this.#node(item, both, from);
      return [this.#aside(item, both, { across, room, from, parent: parent(across) })];
    });
    return { cross, children, ...(this.#firstOnTop(items) && { firstOnTop: true as const }) };
  }

  /** A child that lies elsewhere than its neighbours, in a frame that holds it there: Figma lines all children up alike. */
  #aside(
    item: Item,
    both: [Sizing, Sizing],
    { across, room, from, parent }: { across: Axis; room: Rect; from: Rect; parent: Sizing },
  ): KitFrame {
    const shown = item.is === "text" && both[0] === "HUG" ? item.ink : item.box;
    const box = [...shown] as [number, number, number, number];
    box[across] = start(room, across);
    box[across === 0 ? 2 : 3] = size(room, across);
    const before = start(shown, across) - start(room, across);
    const after = end(room, across) - end(shown, across);
    const late = after < NEAR;
    const middle = near(before, after, 1.05);
    const main = middle ? "CENTER" : late ? "MAX" : "MIN";
    const lead = main === "MIN" ? before : 0;
    const sizing: [Sizing, Sizing] = [...both];
    sizing[across] = parent === "HUG" ? "FIXED" : "FILL";
    const along = (1 - across) as Axis;
    // What fills its room goes on filling this frame.
    const inner = [...both] as [Sizing, Sizing];
    if (both[along] === "FIXED") sizing[along] = "HUG";
    if (before < -NEAR || after < -NEAR) {
      // It is pulled out at a side, and no padding can do that: it lies where it was in a frame of its own.
      if (sizing[along] === "HUG") sizing[along] = "FIXED";
      const place = this.#base({ name: "place", box, opacity: 1 }, sizing, from);
      const still = this.#node(item, [this.#alone(item, 0), this.#alone(item, 1)], box);
      return { kind: "frame", ...place, children: still };
    }
    return {
      kind: "frame",
      ...this.#base({ name: "place", box, opacity: 1 }, sizing, from),
      layout: {
        direction: across === 0 ? "HORIZONTAL" : "VERTICAL",
        gap: 0,
        padding: across === 0 ? [0, 0, 0, round(lead)] : [round(lead), 0, 0, 0],
        main,
        cross: "MIN",
      },
      children: this.#node(item, inner, box),
    };
  }

  #group(item: Group, sizing: readonly [Sizing, Sizing], from: Rect): KitFrame {
    const { row, box } = item;
    const { cross, children, firstOnTop } = this.#children(row, sizing, box, box);
    return {
      kind: "frame",
      ...this.#base(item, sizing, from),
      ...(row.gapVariable && { bound: { itemSpacing: row.gapVariable } }),
      layout: {
        direction: row.axis === 0 ? "HORIZONTAL" : "VERTICAL",
        gap: round(row.gap),
        padding: [0, 0, 0, 0],
        main: row.main,
        cross,
        ...(firstOnTop && { firstOnTop }),
      },
      children,
    };
  }

  #box(item: BoxDraft, sizing: readonly [Sizing, Sizing], from: Rect): KitFrame | KitRect {
    const { look, box } = item;
    if (isPane(item)) return this.#pane(item, sizing, from);
    const [, , width, height] = box;
    const { fills, patches, line: edging } = look.ground(box, this.#odd);
    const paint = (one: KitPaint) => {
      if (patches.length === 0) fills.push(one);
      else patches.push({ fill: one });
    };
    if (item.image) {
      const fit = /contain|scale-down/.test(look.of("object-fit")) ? "FIT" : "FILL";
      paint({ kind: "image", picture: item.image, fit });
    }
    let stroke = look.border(box, this.#odd);
    if (stroke && edging) stroke = { ...stroke, paint: edging };
    const { soft: shadows, rings, style: named } = look.shadows();
    // In CSS a shadow inside the box begins where the border ends, and in Figma at the edge.
    const edge = look.of("border-top-style") === "none" ? 0 : look.px("border-top-width");
    const soft = shadows.map((one) =>
      one.inner && edge > 0 ? { ...one, spread: one.spread + edge } : one,
    );
    const style = soft.every((one, at) => one === shadows[at]) ? named : undefined;
    // Tailwind's endless corner is a number that nobody could read.
    const radius = look.corners(box).map((corner) => round(Math.min(ROUND, corner))) as [
      ...[number, number, number, number],
    ];
    const bound: Record<string, string> = {};
    const bind = (field: string, variable: string | undefined) => {
      if (variable) bound[field] = variable;
    };
    const cornerFields = [
      "topLeftRadius",
      "topRightRadius",
      "bottomRightRadius",
      "bottomLeftRadius",
    ];
    (["top-left", "top-right", "bottom-right", "bottom-left"] as const).forEach((corner, at) => {
      if (radius[at]) bind(cornerFields[at] as string, look.length(`border-${corner}-radius`));
    });
    if (item.said[0] === "set" && sizing[0] === "FIXED") bind("width", look.length("width"));
    if (item.said[1] === "set" && sizing[1] === "FIXED") bind("height", look.length("height"));
    if (stroke) {
      const names = ["top", "right", "bottom", "left"] as const;
      const fields = [
        "strokeTopWeight",
        "strokeRightWeight",
        "strokeBottomWeight",
        "strokeLeftWeight",
      ];
      const weights = typeof stroke.weight === "number" ? undefined : stroke.weight;
      if (!weights) bind("strokeWeight", look.length("border-top-width", true));
      else
        names.forEach((side, at) => {
          if (weights[at]) bind(fields[at] as string, look.length(`border-${side}-width`, true));
        });
    }

    const clips = look.of("overflow-x") !== "visible";
    // One inside that is as thick as the box covers it whole: a tint, which CSS paints under the words.
    const covers = ({ inner, spread }: KitShadow) => inner && spread * 2 >= Math.min(width, height);
    for (const { color, variable } of rings.filter(covers).reverse())
      paint({ kind: "solid", color, ...(variable && { variable }) });
    const lines = rings.filter((ring) => !covers(ring));
    const extra = this.#rings(look, lines, box, radius, {
      hasStroke: stroke !== undefined,
      isEmpty: item.kids.length + patches.length === 0,
    });
    const behind = this.#behind(patches, box, stroke, radius);
    stroke ??= extra.stroke;
    // The lines between the rows of a table lie over the grounds of its cells.
    const line = stroke && isRow(look) && hasGround(item.kids) ? stroke : undefined;
    if (line) stroke = undefined;
    const blur = /blur\(([\d.]+)px\)/.exec(look.of("backdrop-filter"))?.[1];
    const row = this.#row(item);
    const base = this.#base(item, sizing, from);
    const isFilled = fills.length > 0;
    const own = {
      ...(isFilled && { fills }),
      ...(stroke && { stroke }),
      ...(radius.some((corner) => corner > 0) && { radius }),
      ...(isFilled && soft.length > 0 && { shadows: soft }),
      ...(isFilled && style && { shadowStyle: style }),
      // CSS gives the width of the blur's bell, Figma twice that, as both do for a shadow.
      ...(blur && Number(blur) > 0 && { backdrop: 2 * Number(blur) }),
    };
    const loose = isFilled ? [] : soft;
    const [under, dents] = [loose.filter((one) => !one.inner), loose.filter((one) => one.inner)];
    const outlines = [...extra.outlines, ...(line ? [over(line, bound, [width, height])] : [])];
    const outer: KitNode[] = [
      ...(under.length > 0 ? [cast(under, style, [width, height], radius)] : []),
      ...extra.outer,
    ];
    const inner: KitNode[] = [
      ...dents.map((one) => dent(one, edge, [width, height], radius)).reverse(),
      ...extra.inner,
    ];
    const layers = [item.kids, behind, inner, outer, outlines];
    if (layers.every(({ length }) => length === 0))
      return { kind: "rect", ...base, ...own, ...(Object.keys(bound).length > 0 && { bound }) };

    const room = this.#drafter.room(look, box);
    let layout: KitLayout | undefined;
    let content: KitNode[];
    if (row) {
      const placed = this.#children(row, sizing, room, box);
      const flow = this.#flow(item);
      const loose = this.#order.sorted(item.kids.filter((kid) => kid.loose));
      const lies = (kid: Draft) => flow.map((other) => this.#covers(kid, other));
      const isUnder = (kid: Draft) => lies(kid).includes(false) && !lies(kid).includes(true);
      const layersOf = (kids: Draft[]) => kids.flatMap((kid) => this.#loose(kid, box));
      const under = layersOf(loose.filter(isUnder));
      const above = layersOf(loose.filter((kid) => !isUnder(kid)));
      content = placed.firstOnTop
        ? [...above.reverse(), ...placed.children, ...under.reverse()]
        : [...under, ...placed.children, ...above];
      const padding = [0, 0, 0, 0] as [number, number, number, number];
      const fields = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"];
      const weight = stroke?.align === "INSIDE" ? stroke.weight : 0;
      (["top", "right", "bottom", "left"] as const).forEach((name, at) => {
        padding[at] = look.px(`padding-${name}`);
        if (padding[at]) bind(fields[at] as string, look.length(`padding-${name}`));
        // A side of the border without a colour isn't drawn beside the others, and is room all the same.
        const drawn = typeof weight === "number" ? weight : (weight[at] ?? 0);
        const line =
          look.of(`border-${name}-style`) === "none" ? 0 : look.px(`border-${name}-width`);
        if (line > drawn) {
          padding[at] += line - drawn;
          delete bound[fields[at] as string];
        }
      });
      if (row.before) {
        padding[row.axis === 0 ? 3 : 0] += row.before;
        delete bound[row.axis === 0 ? "paddingLeft" : "paddingTop"];
      }
      if (row.after < 0) {
        padding[row.axis === 0 ? 1 : 2] += row.after;
        delete bound[row.axis === 0 ? "paddingRight" : "paddingBottom"];
      }
      bind("itemSpacing", row.gapVariable);
      layout = {
        direction: row.axis === 0 ? "HORIZONTAL" : "VERTICAL",
        gap: round(row.gap),
        padding: padding.map(round) as [number, number, number, number],
        main: row.main,
        cross: placed.cross,
        ...(placed.firstOnTop && { firstOnTop: true as const }),
      };
    } else {
      content = this.#order
        .sorted(item.kids)
        .flatMap((kid) => (kid.loose ? this.#loose(kid, box) : this.#fixed(kid, box)));
    }
    // Only where something would be cut off: a frame that cuts hides the rings around it too.
    const cuts =
      clips &&
      content.some(
        (child) => pokesOut(child, width, height) || rounded(child, [width, height], radius),
      );
    const frame: KitFrame = {
      kind: "frame",
      ...base,
      ...own,
      ...(cuts && { clips: true as const }),
      ...(layout && { layout }),
      ...(Object.keys(bound).length > 0 && { bound }),
      children: layout?.firstOnTop
        ? [...(cuts ? [] : outlines), ...content, ...inner, ...behind, ...(cuts ? [] : outer)]
        : [...(cuts ? [] : outer), ...behind, ...inner, ...content, ...(cuts ? [] : outlines)],
    };
    const whole =
      isFilled && !cuts && soft.some(({ spread }) => spread !== 0) ? this.#surfaced(frame) : frame;
    return cuts && outer.length + outlines.length > 0
      ? this.#ringed(whole, outer, outlines)
      : whole;
  }

  /** What a background shows in a part of its box, or as a pattern: layers under all others, inside the border. */
  #behind(
    patches: readonly Patch[],
    [, , width, height]: Rect,
    stroke: KitStroke | undefined,
    radius: readonly [number, number, number, number],
  ): KitNode[] {
    if (patches.length === 0) return [];
    const weight = stroke?.align === "INSIDE" ? stroke.weight : 0;
    const [top, right, bottom, left] =
      typeof weight === "number" ? [weight, weight, weight, weight] : weight;
    const inside: Rect = [left, top, width - left - right, height - top - bottom];
    const isRound = radius.some((corner) => corner > 0);
    // Round corners cut it off, and the dots at an edge are only half there.
    const isCut = isRound || patches.some(({ stroke }) => stroke);
    const nodes = layersOf(
      patches,
      { inside, size: [width, height] },
      isCut ? [left, top] : [0, 0],
    );
    if (!isCut) return nodes;
    const corners = radius.map((corner, at) => {
      const [across, down] = [at === 0 || at === 3 ? left : right, at < 2 ? top : bottom];
      return round(Math.max(0, corner - Math.min(across, down)));
    }) as [number, number, number, number];
    return [
      {
        ...{ kind: "frame", name: "background", clips: true, x: round(left), y: round(top) },
        ...{ width: round(inside[2]), height: round(inside[3]), across: "FIXED", down: "FIXED" },
        ...{ loose: true, hold: ["STRETCH", "STRETCH"] },
        ...(isRound && { radius: corners }),
        children: nodes,
      },
    ];
  }

  /** A frame that cuts off what lies outside it, in one that doesn't and has its rings. */
  #ringed(frame: KitFrame, under: readonly KitNode[], over: readonly KitNode[]): KitFrame {
    const { name, x, y, width, height, across, down, opacity, ...rest } = frame;
    const inner = (sizing: Sizing) => (sizing === "HUG" ? "HUG" : "FILL");
    return {
      kind: "frame",
      ...{ name, x, y, width, height, across, down },
      ...(opacity !== undefined && { opacity }),
      layout: { direction: "HORIZONTAL", gap: 0, padding: [0, 0, 0, 0], main: "MIN", cross: "MIN" },
      children: [
        ...under,
        {
          ...rest,
          ...{ name: "content", x: 0, y: 0, width, height },
          across: inner(across),
          down: inner(down),
        },
        ...over,
      ],
    };
  }

  /** A frame of which only the content is seen, or what of it lies within the frame or a mask lets through. */
  #pane(item: BoxDraft, sizing: readonly [Sizing, Sizing], from: Rect): KitFrame {
    const { cuts, mask, box } = item;
    const kids = item.kids.flatMap((kid) => this.#loose(kid, box));
    const layer = (hides: Mask | ArtDraft): KitNode => {
      if (typeof hides === "string" || hides.is !== "art")
        return maskLayer(hides, [round(box[2]), round(box[3])]);
      const art = this.#art(hides, ["FIXED", "FIXED"], box);
      return {
        ...art,
        name: "mask",
        loose: true,
        hold: ["STRETCH", "STRETCH"],
        masks: "LUMINANCE",
      };
    };
    return {
      kind: "frame",
      ...this.#base(item, sizing, from),
      ...(cuts && { clips: true }),
      children: mask ? [layer(mask), ...kids.map(uncut)] : kids,
    };
  }

  /**
   * In Figma the shadow of a frame can only be wider or narrower than the frame when it has a fill and
   * cuts off what lies outside. Where nothing lies outside, cutting is no matter. Else the fill and the
   * shadow go to a rectangle under everything.
   */
  #surfaced(frame: KitFrame): KitFrame {
    const { fills, radius, shadows, shadowStyle, backdrop, bound = {}, ...rest } = frame;
    const { width, height } = frame;
    if (!frame.children.some((child) => pokesOut(child, width, height)))
      return { ...frame, clips: true };
    const corners = Object.entries(bound).filter(([field]) => field.endsWith("Radius"));
    const surface: KitRect = {
      kind: "rect",
      name: "surface",
      ...{ x: 0, y: 0, width, height },
      across: "FIXED",
      down: "FIXED",
      loose: true,
      hold: ["STRETCH", "STRETCH"],
      ...(fills && { fills }),
      ...(radius && { radius }),
      ...(shadows && { shadows }),
      ...(shadowStyle && { shadowStyle }),
      ...(backdrop && { backdrop }),
      ...(corners.length > 0 && { bound: Object.fromEntries(corners) }),
    };
    return {
      ...rest,
      ...(radius && { radius }),
      ...(Object.keys(bound).length > 0 && { bound }),
      children: frame.layout?.firstOnTop
        ? [...frame.children, surface]
        : [surface, ...frame.children],
    };
  }

  /** A child of a frame without auto layout. */
  #fixed(item: Draft, from: Rect): KitNode[] {
    const sizing = ([0, 1] as const).map(
      (axis): Sizing =>
        item.is === "text"
          ? axis === 1 || (item.lines === 1 && !item.cut)
            ? "HUG"
            : "FIXED"
          : this.#alone(item, axis),
    ) as [Sizing, Sizing];
    return this.#node(item, sizing, from);
  }

  #loose(item: Draft, parent: Rect): KitNode[] {
    const hold = ([0, 1] as const).map((axis): Hold => {
      const before = start(item.box, axis) - start(parent, axis);
      const after = end(parent, axis) - end(item.box, axis);
      if (near(before, after, 1) && size(item.box, axis) >= size(parent, axis) * 0.8)
        return "STRETCH";
      if (near(before, after, 1)) return "CENTER";
      return after < before ? "MAX" : "MIN";
    }) as [Hold, Hold];
    return this.#fixed(item, parent).map((node) => ({ ...node, loose: true as const, hold }));
  }

  /**
   * Rings: shadows without a blur that are only wider than the box, and outlines. In Figma they are lines
   * outside the box, for a shadow there can't be wider than a frame without a fill. A browser draws a
   * shadow under what is in the box and an outline over it. A line inside the box takes room in a layout,
   * so it is the box's own line only where nothing is in it.
   */
  #rings(
    look: Look,
    rings: readonly KitShadow[],
    [, , width, height]: Rect,
    radius: readonly [number, number, number, number],
    { hasStroke, isEmpty }: { hasStroke: boolean; isEmpty: boolean },
  ): { stroke?: KitStroke; inner: KitRect[]; outer: KitRect[]; outlines: KitRect[] } {
    const [inside, outer, outlines] = [[], [], []] as [KitRect[], KitRect[], KitRect[]];
    let stroke: KitStroke | undefined;
    const least = Math.min(width, height);
    const add = (
      layers: KitRect[],
      off: number,
      weight: number,
      paint: KitStroke["paint"],
      align: "INSIDE" | "OUTSIDE",
    ) => {
      const line: KitStroke = { paint, weight, align };
      if (off === 0 && !hasStroke && !stroke && (align === "OUTSIDE" || isEmpty)) {
        stroke = line;
        return;
      }
      const corner = (own: number) =>
        own > 0 ? round(Math.max(0, Math.min(own, least / 2) + off)) : 0;
      layers.push({
        kind: "rect",
        name: "ring",
        x: round(-off),
        y: round(-off),
        width: round(width + 2 * off),
        height: round(height + 2 * off),
        across: "FIXED",
        down: "FIXED",
        loose: true,
        hold: ["STRETCH", "STRETCH"],
        ...(radius.some((own) => own > 0) && {
          radius: radius.map(corner) as [number, number, number, number],
        }),
        stroke: line,
      });
    };
    let covered = 0;
    for (const { inner, spread, color, variable } of rings) {
      const paint = { kind: "solid" as const, color, ...(variable && { variable }) };
      if (inner) {
        // It begins where the border ends.
        const line = look.of("border-top-style") === "none" ? 0 : look.px("border-top-width");
        add(inside, -line, spread, paint, "INSIDE");
        continue;
      }
      if (spread <= covered + 0.01) continue;
      add(outer, covered, spread - covered, paint, "OUTSIDE");
      covered = spread;
    }
    if (look.of("outline-style") !== "none" && look.px("outline-width") > 0) {
      const paint = look.colour("outline-color");
      if (paint)
        add(outlines, look.px("outline-offset"), look.px("outline-width"), paint, "OUTSIDE");
    }
    return { ...(stroke && { stroke }), inner: inside, outer, outlines };
  }
}
