/**
 * Who lies over whom. CSS sorts by `position` and `z-index`, and an element may take part in that beside
 * things that are far from it in the page. Figma only has the order of the layers in a frame.
 */
import type { Draft } from "./draft.ts";
import type { Rect } from "./page/read.ts";
import type { Look } from "./paints.ts";

/** An element's place in the painting. */
export interface Stack {
  /** Under 0 it is painted before everything, PLAIN is the page's flow, and from 0 on it lies over it. */
  level: number;
  /** Whether what is in it is sorted among itself, and comes along as one. */
  closed: boolean;
}

export const PLAIN = -0.5;
const is = (value: string, none: string) => value === "" || value === none;

export function stackOf(look: Look): Stack {
  const index = look.of("z-index");
  if (!is(index, "auto")) return { level: Number(index), closed: true };
  const position = look.of("position");
  const apart =
    Number(look.of("opacity") || 1) < 1 ||
    look.of("isolation") === "isolate" ||
    /fixed|sticky/.test(position) ||
    (
      ["transform", "translate", "filter", "backdrop-filter", "mask-image", "clip-path"] as const
    ).some((name) => !is(look.of(name), "none"));
  return { level: apart || !is(position, "static") ? 0 : PLAIN, closed: apart };
}

/** The place of a thing in a wrapper that is no layer of its own. */
export function wrapped(outer: Stack, inner: Stack = { level: PLAIN, closed: false }): Stack {
  if (outer.closed) return outer;
  // What is under the page's flow stays there, whatever is around it.
  return inner.level < PLAIN ? inner : { ...inner, level: Math.max(outer.level, inner.level) };
}

/** Something that can be seen, where it is, and when it is painted. */
interface Part {
  box: Rect;
  level: number;
}

const meet = (a: Rect, b: Rect): Rect => {
  const [left, top] = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const right = Math.min(a[0] + a[2], b[0] + b[2]);
  const bottom = Math.min(a[1] + a[3], b[1] + b[3]);
  return [left, top, right - left, bottom - top];
};
/** Things that share less than a hair don't lie over one another. */
const touch = (a: Rect, b: Rect) => {
  const [, , width, height] = meet(a, b);
  return width > 0.3 && height > 0.3;
};
const around = (boxes: readonly Rect[]): Rect => {
  const left = Math.min(...boxes.map(([x]) => x));
  const top = Math.min(...boxes.map(([, y]) => y));
  const right = Math.max(...boxes.map(([x, , width]) => x + width));
  const bottom = Math.max(...boxes.map(([, y, , height]) => y + height));
  return [left, top, right - left, bottom - top];
};

/** How far the lines around a box go. A soft shadow is no matter: it is too pale to cover anything. */
function reach({ look }: Draft): number {
  if (!look) return 0;
  const outline = look.of("outline-style") === "none" ? 0 : look.px("outline-width");
  const off = outline > 0 ? outline + look.px("outline-offset") : 0;
  const rings = look.shadows().rings.map(({ inner, spread }) => (inner ? 0 : spread));
  return Math.max(0, off, ...rings);
}

export class Order {
  readonly #paints: (draft: Draft) => boolean;
  readonly #known = new Map<Draft, { parts: Part[]; box: Rect }>();

  constructor(paints: (draft: Draft) => boolean) {
    this.#paints = paints;
  }

  #parts(draft: Draft): Part[] {
    if (draft.is === "text") return [{ box: draft.ink, level: draft.stack?.level ?? PLAIN }];
    const { level, closed } = draft.stack ?? { level: PLAIN, closed: false };
    const far = reach(draft);
    const [x, y, width, height] = draft.box;
    const own: Part[] = this.#paints(draft)
      ? [{ level, box: [x - far, y - far, width + 2 * far, height + 2 * far] }]
      : [];
    if (draft.is === "art") return own;
    const clips =
      draft.cuts ||
      draft.mask ||
      (!draft.bare && (draft.look.of("overflow-x") || "visible") !== "visible");
    const inner = draft.kids.flatMap((kid) => this.#about(kid).parts);
    return [
      ...own,
      ...inner.flatMap((part): Part[] => {
        const box = clips ? meet(part.box, draft.box) : part.box;
        if (box[2] <= 0 || box[3] <= 0) return [];
        const lifted = part.level < PLAIN ? part.level : Math.max(level, part.level);
        return [{ box, level: closed ? level : lifted }];
      }),
    ];
  }

  #about(draft: Draft) {
    const known = this.#known.get(draft);
    if (known) return known;
    const parts = this.#parts(draft);
    const about = {
      parts,
      box: parts.length > 0 ? around(parts.map(({ box }) => box)) : draft.box,
    };
    this.#known.set(draft, about);
    return about;
  }

  /**
   * Which of two things covers the other where both are, "first" or "second" as they come in the page.
   * Nothing when they don't lie over one another.
   */
  above(first: Draft, second: Draft): "first" | "second" | undefined {
    const [a, b] = [this.#about(first), this.#about(second)];
    if (!touch(a.box, b.box)) return undefined;
    let [high, low] = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const one of a.parts)
      for (const other of b.parts)
        if (touch(one.box, other.box)) {
          high = Math.max(high, one.level);
          low = Math.max(low, other.level);
        }
    if (high === Number.NEGATIVE_INFINITY) return undefined;
    // Of two on the same level, the later one is painted later.
    return high > low ? "first" : "second";
  }

  /** Whether a part of a thing lies under another thing and a part over it: a ring round something. */
  encloses(one: Draft, other: Draft): boolean {
    const [a, b] = [this.#about(one), this.#about(other)];
    const levels = b.parts.flatMap(({ box, level }) =>
      a.parts.filter((part) => touch(part.box, box)).map((part) => part.level - level),
    );
    return levels.some((level) => level > 0) && levels.some((level) => level < 0);
  }

  /** From the lowest to the topmost. What doesn't touch stays in the order of the page. */
  sorted<T extends Draft>(drafts: readonly T[]): T[] {
    const list: T[] = [];
    for (const draft of drafts) {
      const at = list.findIndex((other) => this.above(other, draft) === "first");
      if (at < 0) list.push(draft);
      else list.splice(at, 0, draft);
    }
    return list;
  }
}
