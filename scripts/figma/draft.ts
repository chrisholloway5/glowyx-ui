/**
 * The first half of the way from a page to layers: what the reader saw becomes a tree of things to draw,
 * in the page's own coordinates, with what the sheet says of their sizes. place.ts then lays it out.
 */
import type { KitPaint, KitPath, KitRun, KitStroke, KitVector } from "../../apps/figma/src/kit.ts";
import { rect, type Subpath } from "../icons/geometry.ts";
import { type Cut, cropped, cutOf, rectangleOf } from "./clips.ts";
import { filterOf, type Tint } from "./filters.ts";
import { turnedWay } from "./gradients.ts";
import { type Mask, maskOf, plateOf, shapeMask } from "./masks.ts";
import type { Reading } from "./open.ts";
import { PLAIN, type Stack, stackOf, wrapped } from "./order.ts";
import { linePath, type Ovals, ovalPath } from "./outlines.ts";
import { get, said } from "./page/props.ts";
import type {
  RawBox,
  RawKid,
  RawLabel,
  RawMask,
  RawShape,
  RawText,
  Rect,
  Turned,
} from "./page/read.ts";
import { Look, type Palette, SIDES, svgGradient, type Tints } from "./paints.ts";
import { boundsOf, closeAll, dashed, moved, pathData } from "./shapes.ts";

export type Axis = 0 | 1;
/** What a sheet says of a width or a height: nothing, all there is, or a length. */
export type Said = "auto" | "full" | "set";

interface Common {
  name: string;
  /** Where it lies in the page. */
  box: Rect;
  said: readonly [Said, Said];
  /** Whether it takes what room is left beside the others. */
  grows: boolean;
  /** Sides on which an automatic margin pushes it away: top, right, bottom, left. */
  pushed: readonly [boolean, boolean, boolean, boolean];
  /** Takes no room beside the others. */
  loose?: true;
  /** When it is painted. Without it, in the page's flow. */
  stack?: Stack;
  look?: Look;
  opacity: number;
  /** What a filter does to all of it. */
  drops?: KitVector["drops"];
  blur?: number;
}

export interface TextDraft extends Common {
  is: "text";
  /** The letters alone, without the room to their sides. */
  ink: Rect;
  runs: KitRun[];
  lines: number;
  cut?: number;
  align?: "CENTER" | "RIGHT";
  wrap?: "BALANCE" | "PRETTY";
  /** A line along the edges of the letters. */
  stroke?: KitStroke;
}

export interface ArtDraft extends Common {
  is: "art";
  /** Vectors, from the corner of the box, with labels, boxes and drawings where they are on the page. */
  parts: (KitVector | TextDraft | BoxDraft | ArtDraft)[];
}

export interface BoxDraft extends Common {
  is: "box";
  look: Look;
  kids: Draft[];
  image?: string;
  /** Shows nothing of its own, only what is in it. */
  bare?: true;
  /** Shows nothing of its own, and hides of its content what lies outside it. */
  cuts?: true;
  /** Shows nothing of its own, and of its content only what the mask lets through: a drawing, where it is light. */
  mask?: Mask | ArtDraft;
}

/** What hides a part of something: a frame that cuts, or a mask. */
type Veil = Pick<BoxDraft, "box" | "cuts" | "mask">;
/** What lies around some parts of a drawing: what hides some of them, or a group with a filter. */
type Around = Veil & Filtered & { by: string };

export type Draft = TextDraft | ArtDraft | BoxDraft;

/** Whether a box shows nothing of its own. */
export const isPane = ({ bare, cuts, mask }: BoxDraft): boolean =>
  bare === true || cuts === true || mask !== undefined;

export interface Drafting {
  reading: Reading;
  palette: Palette;
  /** Hears what of the piece can't be shown as it is. */
  odd: (what: string) => void;
  /** What the names of its pictures begin with. */
  names?: string;
}

/** A picture as it is shown: its source, its size, and the filter over it as the sheet writes it. */
export interface Picture {
  source: string;
  width: number;
  height: number;
  filter: string;
}

/** What a filter gives a layer beside another colour. */
type Filtered = Pick<Common, "drops" | "blur">;
const has = ({ drops, blur }: Filtered) => drops !== undefined || blur !== undefined;

const NONE: readonly [boolean, boolean, boolean, boolean] = [false, false, false, false];
/** How words are shared out between the lines, by the sheet's word for it. */
const wraps: Readonly<Record<string, TextDraft["wrap"]>> = {
  balance: "BALANCE",
  pretty: "PRETTY",
};
/** How a line under words is drawn. Figma has no dashes, and dots come nearest to them. */
const lines: Readonly<Record<string, "DOTTED" | "WAVY">> = {
  dotted: "DOTTED",
  dashed: "DOTTED",
  wavy: "WAVY",
};
const union = (boxes: readonly Rect[]): Rect => {
  const left = Math.min(...boxes.map(([x]) => x));
  const top = Math.min(...boxes.map(([, y]) => y));
  const right = Math.max(...boxes.map(([x, , w]) => x + w));
  const bottom = Math.max(...boxes.map(([, y, , h]) => y + h));
  return [left, top, right - left, bottom - top];
};

export { union };

/** To which side the words of a text lie in a wider box, if they lie at one or in the middle. */
function sideOf({ box, ink, lines, align }: TextDraft, [x, , width]: Rect) {
  const [left, right] = [ink[0] - x, x + width - ink[0] - ink[2]];
  // Several lines fill their box, or lie in it as they did before.
  if (lines > 1 && Math.abs(box[0] - x) + Math.abs(box[2] - width) < 1) return align ?? "LEFT";
  if (Math.abs(left) + Math.abs(right) < 1.2) return align ?? "LEFT";
  if (Math.abs(left) < 0.6 && (align === undefined || lines === 1)) return "LEFT";
  if (Math.abs(right) < 0.6) return "RIGHT";
  return Math.abs(left - right) < 1.2 ? "CENTER" : undefined;
}

/** The kind of a font: by its own name, or by the kind that its list ends with, as in `Cambria, serif`. */
export const familyOf = (css: string): KitRun["family"] => {
  const names = css.split(",").map((name) => name.trim().toLowerCase());
  const [first = "", last = first] = [names[0], names.at(-1)];
  if (/mono|consolas|menlo|courier/.test(first) || last === "monospace") return "mono";
  return (/serif/.test(first) && !/sans/.test(first)) || last === "serif" ? "serif" : "sans";
};

/** The boxes of an element that a line breaks in. Where a part of a line reads by itself, it has a box of its own there. */
function joined(boxes: readonly Rect[]): Rect[] {
  const all: Rect[] = [];
  for (const box of boxes) {
    const before = all.at(-1);
    const isSame =
      before && Math.abs(before[1] - box[1]) < 0.6 && Math.abs(before[3] - box[3]) < 0.6;
    const [first, last] = before && before[0] > box[0] ? [box, before] : [before ?? box, box];
    if (isSame && last[0] - first[0] - first[2] < 0.6) all[all.length - 1] = union([before, box]);
    else all.push(box);
  }
  return all;
}

/** What a sheet says of a size, in one word. */
function saidOf(look: Look, name: "width" | "height"): Said {
  const text = said(look.light, name);
  if (text === "" || text === "auto" || /content/.test(text)) return "auto";
  return text === "100%" ? "full" : "set";
}

export class Drafter {
  readonly #reading: Reading;
  readonly #palette: Palette;
  readonly #odd: (what: string) => void;
  readonly #looks = new Map<string, Look>();
  /** What the filters around each element do to its colours. */
  readonly #tints = new Map<string, Tints>();
  /** The part of the component that each element is, or is in. */
  readonly #slots = new Map<string, string>();
  /** The pictures it met: their names, and how large they are shown. */
  readonly pictures = new Map<string, Picture>();
  /** What see-through letters show of the element that is being drafted, and where that lies. */
  #letters: { paint: KitPaint; box: Rect } | undefined;

  readonly #names: string;

  constructor({ reading, palette, odd, names = "picture" }: Drafting) {
    this.#names = names;
    this.#reading = reading;
    this.#palette = palette;
    this.#odd = odd;
  }

  look(key: string): Look {
    const look =
      this.#looks.get(key) ?? new Look(this.#reading, this.#palette, key, this.#tintsOf(key));
    this.#looks.set(key, look);
    return look;
  }

  /**
   * What an element's own filter does to colours, after those of the elements around it. An opacity that is
   * another by night does the same: a layer of Figma has one, and a colour has two values.
   */
  #tinted(key: string, [day, night]: Tints): Tints {
    const { light, dark } = this.#reading;
    const own = (style: readonly string[] | undefined): Tint => filterOf(get(style, "filter")).tint;
    const [seen, seenByNight] = [light[key], dark[key]].map((style) =>
      Number(get(style, "opacity") || 1),
    ) as [number, number];
    const isOther = Math.abs(seen - seenByNight) > 0.01;
    return [
      [...own(light[key]), ...(isOther ? [["opacity", seen] as const] : []), ...day],
      [...own(dark[key]), ...(isOther ? [["opacity", seenByNight] as const] : []), ...night],
    ];
  }

  #tintsOf(key: string): Tints {
    const [element = key, part] = key.split("::");
    const tints = this.#tints.get(element) ?? [[], []];
    return part ? this.#tinted(key, tints) : tints;
  }

  /** Hands the filters of an element on to all in it, for each colour in it is another behind them. */
  #handOn(kids: readonly RawKid[], around: Tints): void {
    for (const kid of kids) {
      // Words have the style of the element that they stand in.
      if (kid.is === "other" || kid.is === "text") continue;
      let tints = around;
      for (const key of kid.is === "box" ? [kid.key] : [...kid.within, kid.key]) {
        tints = this.#tinted(key, tints);
        this.#tints.set(key, tints);
      }
      if (kid.is === "box") this.#handOn(kid.kids, tints);
    }
  }

  #common(look: Look, box: Rect, name: string): Common & { look: Look } {
    const margin = (side: "top" | "right" | "bottom" | "left") =>
      said(look.light, `margin-${side}`) === "auto";
    const position = look.of("position");
    const loose = position === "absolute" || position === "fixed";
    return {
      name,
      box,
      said: [saidOf(look, "width"), saidOf(look, "height")],
      grows: Number(look.of("flex-grow")) > 0,
      pushed: [margin("top"), margin("right"), margin("bottom"), margin("left")],
      look,
      opacity: look.opacity(),
      stack: stackOf(look),
      ...(loose && { loose: true as const }),
    };
  }

  /** The line under or through some words. One that is drawn by an element around them goes on into them. */
  #lined(look: Look): Pick<KitRun, "underline" | "strike" | "underlined"> {
    const line = look.of("text-decoration-line");
    if (line.includes("line-through")) return { strike: true };
    if (!line.includes("underline")) return {};
    const [offset, weight] = [
      look.maybe("text-underline-offset"),
      look.maybe("text-decoration-thickness"),
    ];
    const colour = look.colour("text-decoration-color");
    const isOwn = JSON.stringify(colour) !== JSON.stringify(look.colour("color"));
    const style = lines[look.of("text-decoration-style")];
    const how = {
      ...(style && { style }),
      ...(offset !== undefined && { offset }),
      ...(weight !== undefined && { weight }),
      ...(colour && isOwn && { paint: colour }),
    };
    return { underline: true, ...(Object.keys(how).length > 0 && { underlined: how }) };
  }

  #run(key: string, text: string, lined = key): KitRun {
    const look = this.look(key);
    const size = look.px("font-size");
    const line = look.maybe("line-height");
    const spacing = look.px("letter-spacing");
    const [sizeVariable, weightVariable] = [look.length("font-size"), look.weight()];
    // Letters may be filled in another colour than the text has.
    const isOther = this.#fillsApart(look);
    return {
      text,
      family: familyOf(look.of("font-family")),
      weight: Number(look.of("font-weight")) || 400,
      size,
      fill: look.colour(isOther ? "-webkit-text-fill-color" : "color") ?? {
        kind: "solid",
        color: [0, 0, 0, 0],
      },
      ...(look.of("font-style") !== "normal" && { italic: true as const }),
      ...(Math.abs(spacing) > 0.001 && { spacing }),
      ...(line !== undefined && { line }),
      ...this.#lined(this.look(lined)),
      ...(look.of("text-transform") === "uppercase" && { upper: true as const }),
      ...(sizeVariable && { sizeVariable }),
      ...(weightVariable && { weightVariable }),
    };
  }

  #fillsApart(look: Look): boolean {
    const own = "-webkit-text-fill-color";
    return (
      look.of(own) !== "" &&
      (look.of(own) !== look.of("color") || look.dark(own) !== look.dark("color"))
    );
  }

  /** The words of a `::before` or an `::after` that stand in one line with the words of the element, such as quotation marks. */
  #spoken(key: string, next: RawText | undefined, isBefore: boolean): RawText | undefined {
    const about = this.#reading.pseudos[key];
    const beside = isBefore ? next?.lines[0] : next?.lines.at(-1);
    const [own] = about?.words?.lines ?? [];
    if (!next || !beside || !own || !about?.words || about.turned || about.words.lines.length > 1)
      return undefined;
    const look = this.look(key);
    const isPlain =
      look.of("display") === "inline" &&
      !/absolute|fixed/.test(look.of("position")) &&
      look.opacity() === 1 &&
      Math.abs(look.px("font-size") - this.look(next.key).px("font-size")) < 0.1 &&
      !this.paints(look, about.box);
    const space = isBefore ? (next.lead ?? 0) : (next.tail ?? 0);
    const apart = isBefore
      ? beside[0] + space - own[0] - own[2]
      : own[0] - beside[0] - beside[2] + space;
    const isBeside = Math.abs(apart) < 0.6 && Math.abs(own[1] - beside[1]) < 0.6;
    if (!isPlain || !isBeside) return undefined;
    return { is: "text", key, text: about.words.text, lines: [own] };
  }

  /** An element's words with those that its sheet puts before and after them, or undefined where these stand by themselves. */
  #said(raw: RawBox): RawText[] | undefined {
    const words = (raw.kids as (RawText | RawBox)[]).flatMap((kid) => this.#texts(kid));
    const real = words.filter(({ lines, text }) => lines.length > 0 && text.trim() !== "");
    const all = [...words];
    for (const key of this.#pseudos(raw.key)) {
      const isBefore = key.endsWith("::before");
      if (!isBefore && !key.endsWith("::after")) return undefined;
      const spoken = this.#spoken(key, isBefore ? real[0] : real.at(-1), isBefore);
      if (!spoken) return undefined;
      if (isBefore) all.unshift(spoken);
      else all.push(spoken);
    }
    return all;
  }

  /** Text that is only text: no fill, no line, no picture in it. */
  #isPlain(kid: RawKid): kid is RawText | RawBox {
    if (kid.is === "text") return true;
    if (kid.is !== "box" || kid.field || kid.tag === "svg" || kid.image) return false;
    const look = this.look(kid.key);
    if (look.of("display") !== "inline" || /absolute|fixed/.test(look.of("position"))) return false;
    if (SIDES.some((side) => look.px(`padding-${side}`) + look.px(`border-${side}-width`) > 0))
      return false;
    const apart = (side: "left" | "right") => Number.parseFloat(said(look.light, `margin-${side}`));
    if (Math.abs(apart("left")) + Math.abs(apart("right")) > 0.1) return false;
    if (this.paints(look, kid.box) || look.of("background-clip") === "text") return false;
    if (look.opacity() < 1 || has(look.filtered(() => {}))) return false;
    if (!kid.kids.every((inner) => this.#isPlain(inner))) return false;
    return this.#pseudos(kid.key).length === 0 || this.#said(kid) !== undefined;
  }

  /** Where words come in the painting, for which an element that is only text may be positioned. */
  #levelOf(kid: RawText | RawBox): number {
    if (kid.is === "text") return kid.text.trim() === "" ? Number.POSITIVE_INFINITY : PLAIN;
    const inner = Math.min(...(kid.kids as (RawText | RawBox)[]).map((one) => this.#levelOf(one)));
    return Number.isFinite(inner)
      ? wrapped(stackOf(this.look(kid.key)), { level: inner, closed: false }).level
      : inner;
  }

  #texts(kid: RawText | RawBox): RawText[] {
    if (kid.is === "text") return [kid];
    return this.#said(kid) ?? (kid.kids as (RawText | RawBox)[]).flatMap((k) => this.#texts(k));
  }

  /** One text of all that follows on another, in the element `of`. A line of null is the font's own. */
  #paragraph(
    texts: readonly RawText[],
    of: Look,
    room?: Rect,
    line: number | null = of.maybe("line-height") ?? null,
  ): TextDraft | undefined {
    const runs: { key: string; text: string; lined?: string | undefined }[] = [];
    for (const { key, text, lined } of texts) {
      const before = runs.at(-1);
      const clean =
        /\s$/.test(before?.text ?? " ") && !of.of("white-space").startsWith("pre")
          ? text.replace(/^ +/, "")
          : text;
      if (clean === "") continue;
      if (before && text === "\n") before.text = before.text.replace(/ +$/, "");
      if (before?.key === key && before.lined === lined) before.text += clean;
      else runs.push({ key, text: clean, lined });
    }
    const last = runs.at(-1);
    if (last) last.text = last.text.replace(/\s+$/, "");
    const real = runs.filter(({ text }) => text !== "");
    // A space at either end is no part of the words, and the page keeps room for it.
    const said = texts.filter(({ text, lines }) => lines.length > 0 && text.trim() !== "");
    const rects = said.flatMap(({ lines, lead = 0, tail = 0 }, at) =>
      lines
        .map(([x, y, width, height], line): Rect => {
          const [first, last] = [
            at + line === 0,
            at === said.length - 1 && line === lines.length - 1,
          ];
          const [before, after] = [first ? lead : 0, last ? tail : 0];
          return [x + before, y, width - before - after, height];
        })
        .filter(([, , , height]) => height > 0.05),
    );
    if (real.length === 0 || rects.length === 0) return undefined;

    const middles: number[] = [];
    for (const [, y, , h] of rects) {
      const middle = y + h / 2;
      if (!middles.some((other) => Math.abs(other - middle) < h * 0.6)) middles.push(middle);
    }
    middles.sort((a, b) => a - b);
    const drawn = real.map(({ key, text, lined }) => this.#run(key, text, lined));
    const letters = union(rects);
    // The browser puts whole pixels above the letters when it shares out what the line has more.
    // Of words in two sizes it is the large ones that say where the line is.
    const [, high = 0, , tall = 0] = rects
      .filter(([, y, , h]) => Math.abs(y + h / 2 - (middles[0] ?? 0)) < h * 0.6)
      .reduce((most, rect) => (rect[3] > most[3] ? rect : most));
    const top = line === null ? letters[1] : high - Math.floor((line - tall) / 2 + 0.001);
    const height = line === null ? letters[3] : line * middles.length;
    for (const run of drawn) {
      if (line === null) delete run.line;
      else run.line = line;
    }

    const [x, , width] = letters;
    const wide = room ? room[2] : width;
    const clamp = Number(of.of("-webkit-line-clamp"));
    const over = room !== undefined && width > wide + 0.6;
    const cut = clamp > 0 ? clamp : over && of.of("text-overflow") === "ellipsis" ? 1 : undefined;
    if (cut && over && of.of("direction") === "rtl") this.#odd("dots at the left end of a line");
    const ink: Rect = [over ? (room?.[0] ?? x) : x, top, over ? wide : width, height];
    const place: Rect = room ? [room[0], top, wide, height] : ink;
    const filled = this.#letters;
    if (filled) {
      const [left, up] = [place[0] - filled.box[0], place[1] - filled.box[1]];
      const fill = cropped(filled.paint, [left, up, place[2], place[3]], filled.box);
      for (const run of drawn)
        if (run.fill.kind === "solid" && run.fill.color[3] < 0.01) run.fill = fill;
    }
    const align = of.of("text-align");
    const right = align === "right" || align === "end";
    const wrap = wraps[of.of("text-wrap-style")];
    const [edge, edging] = [
      of.px("-webkit-text-stroke-width"),
      of.colour("-webkit-text-stroke-color"),
    ];
    const isEdged = edge > 0.01 && edging !== undefined && edging.color[3] > 0;
    // A line that is painted first shows only where it stands out of the letters.
    const isUnder = /^(stroke|markers stroke)/.test(of.of("paint-order"));
    const outside =
      isUnder && drawn.every(({ fill }) => fill.kind === "solid" && fill.color[3] > 0.99);
    return {
      is: "text",
      // The part it is, and not its words: Figma keeps what was changed on an instance when another
      // variant is chosen, for layers that have the same name in both.
      name: this.#slots.get(of.key) ?? "text",
      box: place,
      ink,
      said: ["auto", "auto"],
      grows: false,
      pushed: NONE,
      opacity: 1,
      runs: drawn,
      lines: middles.length,
      ...(cut && { cut }),
      ...(align === "center" && { align: "CENTER" as const }),
      ...(right && { align: "RIGHT" as const }),
      ...(wrap && { wrap }),
      ...(isEdged && {
        stroke: {
          paint: edging,
          weight: outside ? edge / 2 : edge,
          align: outside ? ("OUTSIDE" as const) : ("CENTER" as const),
        },
      }),
    };
  }

  /** Where the content of an element goes: its box without its lines and paddings. */
  room(look: Look, [x, y, width, height]: Rect): Rect {
    const edge = look.borders();
    const [top, right, bottom, left] = SIDES.map(
      (side, at) => look.px(`padding-${side}`) + (edge[at] ?? 0),
    ) as [number, number, number, number];
    return [x + left, y + top, width - left - right, height - top - bottom];
  }

  #pseudos(key: string): string[] {
    return ["marker", "before", "after"]
      .map((which) => `${key}::${which}`)
      .filter((at) => at in this.#reading.pseudos);
  }

  /** A `::before` or `::after`. */
  #pseudo(key: string): Draft[] {
    const look = this.look(key);
    return this.#filtered(this.#pseudoDrawn(key, look), look);
  }

  #pseudoDrawn(key: string, look: Look): Draft[] {
    const about = this.#reading.pseudos[key];
    if (!about) return [];
    const { box, turned, words } = about;
    const [, , width, height] = box;
    const common = this.#common(look, box, key.replace(/^.*::/, ""));
    if (words && words.text.trim() !== "") {
      if (turned) this.#odd("turned words");
      const { loose = key.endsWith("::marker") ? true : undefined, stack } = common;
      const room = this.room(look, box);
      // In a box that is wider than its words they lie at the side that the sheet says.
      const isWider =
        room[2] > union(words.lines)[2] + 0.6 && !/flex|grid/.test(look.of("display"));
      const isCut = look.of("overflow-x") !== "visible" && look.of("text-overflow") === "ellipsis";
      const text = this.#paragraph(
        [{ is: "text", key, text: words.text, lines: [...words.lines] }],
        look,
        isWider || isCut ? room : undefined,
      );
      if (!text) return [];
      if (this.paints(look, box)) return [{ ...common, is: "box", look, kids: [text] }];
      return [{ ...text, ...(stack && { stack }), ...(loose && { loose }) }];
    }
    if (width < 0.05 || height < 0.05 || !this.paints(look, box)) return [];
    if (turned) return this.#turned(turned, box, look, common);
    return [{ ...common, is: "box", kids: [], look }];
  }

  /** A box that is turned, such as a small diamond, without what is in it: its shape as it stands there. */
  #turned(turned: Turned, box: Rect, look: Look, common: Common): Draft[] {
    if (!this.paints(look, box)) return [];
    const [width, height] = turned.size;
    const own: Rect = [0, 0, width, height];
    const fills = look.fills(own, this.#odd).map((fill) => {
      if (fill.kind === "solid" || fill.kind === "image") return fill;
      const transform = turnedWay(fill.transform, turned.matrix, turned.size, [box[2], box[3]]);
      return { ...fill, transform };
    });
    const border = look.border(own, this.#odd);
    const { rings, soft } = look.shadows();
    const corner = look.px("border-top-left-radius");
    const shape = (
      off: number,
      more: Pick<KitVector, "fills" | "stroke">,
      [x, y, wide, high]: Rect = [-off, -off, width + 2 * off, height + 2 * off],
    ): KitVector => {
      const outline = rect(x, y, wide, high, corner > 0 ? Math.max(0, corner + off) : 0);
      const subpaths = turnedShape(pathData([outline]), turned, box);
      const { left, top, right, bottom } = boundsOf(subpaths);
      return {
        ...{ kind: "vector", name: "shape", x: left, y: top },
        ...{ width: right - left, height: bottom - top, across: "FIXED", down: "FIXED" },
        paths: [{ data: pathData(subpaths, -left, -top), rule: more.fills ? "NONZERO" : "NONE" }],
        ...more,
      };
    };
    const line = (off: number, weight: number, paint: KitPaint) =>
      shape(off, { stroke: { paint, weight, align: "CENTER" } });
    // Figma has no line on one side of a shape: each side is a strip of its own.
    const { weight = 0, paint = undefined } = border ?? {};
    const [top, right, bottom, left] = look.borders();
    const isUneven = typeof weight !== "number";
    const strips: Rect[] = isUneven
      ? [
          [0, 0, width, top],
          [width - right, top, right, height - top - bottom],
          [0, height - bottom, width, bottom],
          [0, top, left, height - top - bottom],
        ]
      : [];
    const isStrange = paint?.kind === "linear" || (isUneven && corner > 0);
    if (isStrange || soft.length > 0) this.#odd("a turned box");
    const parts: KitVector[] = [
      ...rings
        .filter(({ inner }) => !inner)
        .map(({ spread, color, variable }) =>
          line(spread / 2, spread, { kind: "solid", color, ...(variable && { variable }) }),
        ),
      ...(fills.length > 0 ? [shape(0, { fills })] : []),
      ...(paint && !isUneven ? [line(-weight / 2, weight, paint)] : []),
      ...strips
        .filter(([, , wide, high]) => paint && wide > 0 && high > 0)
        .map((strip) => shape(0, { fills: paint ? [paint] : [] }, strip)),
    ];
    return [{ ...common, is: "art", parts, said: ["set", "set"] }];
  }

  /** Whether a box shows anything by itself, be it something that Figma can't show. */
  paints(look: Look, box: Rect): boolean {
    const { soft, rings } = look.shadows();
    const line = look.border(box, () => {})?.paint;
    let isStrange = false;
    const { fills, patches } = look.ground(box, () => {
      isStrange = true;
    });
    return (
      isStrange ||
      fills.length + patches.length > 0 ||
      (line !== undefined && (line.kind !== "solid" || line.color[3] > 0)) ||
      soft.length + rings.length > 0 ||
      (look.of("outline-style") !== "none" && look.px("outline-width") > 0)
    );
  }

  /** Whether a box shows more than fills: a line, round corners, a shadow. */
  #hasEdge(look: Look, box: Rect): boolean {
    const { soft, rings } = look.shadows();
    const { patches } = look.ground(box, () => {});
    return (
      look.border(box, () => {}) !== undefined ||
      look.px("border-top-left-radius") > 0 ||
      soft.length + rings.length + patches.length > 0
    );
  }

  /** A box without content that is cut to a shape: the shape, with the box's fills. */
  #cut(cut: Exclude<Cut, string>, raw: RawBox, look: Look, common: Common): Draft[] {
    const subpaths = moved(cut.data, [1, 0, 0, 1, 0, 0]);
    const { left, top, right, bottom } = boundsOf(subpaths);
    const [width, height] = [right - left, bottom - top];
    const fills = look.fills(raw.box, this.#odd);
    if (fills.length === 0 || width < 0.05 || height < 0.05) return [];
    const vector: KitVector = {
      kind: "vector",
      name: "shape",
      ...{ x: left, y: top, width, height },
      across: "FIXED",
      down: "FIXED",
      paths: [{ data: pathData(subpaths, -left, -top), rule: cut.rule }],
      fills: fills.map((fill) => cropped(fill, [left, top, width, height], raw.box)),
    };
    return [{ ...common, is: "art", parts: [vector] }];
  }

  #strange(raw: RawBox, look: Look): void {
    if (raw.tag === "canvas") this.#odd("a canvas");
    if (raw.tag === "video" || raw.tag === "iframe") this.#odd(`a ${raw.tag}`);
    if (raw.turned && raw.image) this.#odd("a turned picture");
    if (raw.turned && (raw.field || raw.kids.some(({ is }) => is === "text")))
      this.#odd("turned words");
    if (look.of("mix-blend-mode") !== "normal") this.#odd("a blend mode");
    if (look.of("writing-mode") !== "horizontal-tb") this.#odd("upright text");
    for (const what of raw.odd ?? []) this.#odd(what);
  }

  /** What a clip path leaves of an element, from the corner of the plain box around it. */
  #cutOf(raw: RawBox, look: Look): Cut {
    const { box, turned } = raw;
    const isFull = raw.kids.length + this.#pseudos(raw.key).length > 0;
    const clip = look.of("clip-path");
    if (clip.startsWith("url")) return "whole";
    const cut = cutOf(clip, turned ? [0, 0, ...turned.size] : box, isFull);
    return turned && typeof cut === "object"
      ? { ...cut, data: turnedPath(cut.data, turned, box) }
      : cut;
  }

  /** Whether an element is nothing but a fill, which then has the shape that it is cut to. */
  #isFill = (raw: RawBox, look: Look) =>
    raw.kids.length + this.#pseudos(raw.key).length === 0 &&
    raw.tag !== "svg" &&
    !raw.image &&
    !this.#hasEdge(look, raw.box);

  #mask(look: Look, box: Rect, isFull: boolean): Mask {
    const image = look.of("mask-image");
    if (image === "none" || image === "") return "all";
    const [x, y, width, height] = box;
    const [top, right, bottom, left] = look.borders();
    const [roomX, roomY, wide, high] = this.room(look, box);
    const mask = maskOf(
      {
        ...{ image, size: look.of("mask-size"), place: look.of("mask-position") },
        ...{ repeat: look.of("mask-repeat"), composite: look.of("mask-composite") },
        ...{ origin: look.of("mask-origin"), clip: look.of("mask-clip") },
      },
      {
        "border-box": [0, 0, width, height],
        "padding-box": [left, top, width - left - right, height - top - bottom],
        "content-box": [roomX - x, roomY - y, wide, high],
      },
      // Within a round corner its parts are round too, by as much less as they lie further in.
      {
        // What is in it doesn't have its corners, and is cut off at them by the mask.
        ...(isFull && { "border-box": look.corners(box) }),
        "padding-box": inner(look.corners(box), [top, right, bottom, left]),
        "content-box": inner(look.corners(box), [
          ...[roomY - y, x + width - roomX - wide, y + height - roomY - high, roomX - x],
        ] as [number, number, number, number]),
      },
    );
    if (!mask) this.#odd("a mask");
    return mask ?? "all";
  }

  /** What hides a part of an element: a frame that cuts, where a rectangle is left of it, or a mask. */
  #veil(raw: RawBox, look: Look): Veil | undefined {
    const mask = this.#mask(look, raw.box, raw.kids.length + this.#pseudos(raw.key).length > 0);
    if (raw.turned && mask !== "all") this.#odd("a mask");
    const cut = this.#cutOf(raw, look);
    if (cut === "strange") this.#odd("a clip path");
    if (typeof cut === "string" || (this.#isFill(raw, look) && !raw.turned))
      return mask === "all" ? undefined : { box: raw.box, mask };
    const veil = veilOf(cut, raw.box);
    if (mask === "all") return veil;
    const [, , width, height] = raw.box;
    const shape = shapeMask(cut.data, cut.rule, [0, 0, width, height]);
    return { box: raw.box, mask: { is: "both", of: [shape, mask] } };
  }

  /** What is turned: its own shape, and over that what is in it, where it lies. */
  #askew(raw: RawBox, turned: Turned, look: Look, common: Common): Draft[] {
    if (raw.kids.length === 0) return this.#turned(turned, raw.box, look, common);
    const { stack: _, ...rest } = common;
    const within = { ...rest, opacity: 1, loose: true as const };
    const own = this.#turned(turned, raw.box, look, { ...within, name: "surface" });
    const kids = this.#kids(raw, look, raw.box);
    if (kids.length === 0) return own.map((part) => ({ ...part, ...common }));
    let inside = kids;
    if (look.of("overflow-x") !== "visible") {
      const edge = look.borders();
      const [[wide, high], [top, right, bottom, left]] = [turned.size, edge];
      const room: Rect = [left, top, wide - left - right, high - top - bottom];
      const plate = plateOf(room, inner(look.corners([0, 0, wide, high]), edge));
      const cut = { data: turnedPath(plate, turned, raw.box), rule: "NONZERO" as const };
      inside = [{ ...within, name: "content", is: "box", look, kids, ...veilOf(cut, raw.box) }];
    }
    const [kid] = inside;
    if (own.length > 0 || inside.length > 1 || !kid)
      return [{ ...common, is: "box", look, kids: [...own, ...inside], bare: true }];
    // What only turns one thing is no layer.
    const { loose, stack, opacity } = common;
    return [
      {
        ...kid,
        ...{ grows: false, pushed: NONE, said: ["set", "set"], opacity: kid.opacity * opacity },
        ...(stack && { stack: wrapped(stack, kid.stack) }),
        ...(loose && { loose }),
      },
    ];
  }

  /** Gives what is drawn of an element the shadows and the blur that its filter gives all of it. */
  #filtered(drafts: Draft[], look: Look): Draft[] {
    const { drops = [], blur = 0 } = look.filtered(this.#odd);
    if (drops.length + blur === 0) return drafts;
    // One that only wraps another is no layer, and the other may have a filter too.
    return drafts.map((draft) => {
      const [shadows, soft] = [[...(draft.drops ?? []), ...drops], (draft.blur ?? 0) + blur];
      return {
        ...draft,
        ...(shadows.length > 0 && { drops: shadows }),
        ...(soft > 0 && { blur: soft }),
      };
    });
  }

  /** What an element is as something to draw: often one thing, several when it is only a wrapper. */
  draft(raw: RawBox, root = false, part?: string): Draft[] {
    if (root) this.#handOn([raw], [[], []]);
    const look = this.look(raw.key);
    const own = raw.slot ?? part;
    if (own) this.#slots.set(raw.key, own);
    if (look.of("display") === "contents") {
      return raw.kids.flatMap((kid) => (kid.is === "box" ? this.draft(kid, false, own) : []));
    }
    this.#strange(raw, look);
    const common = this.#common(look, raw.box, raw.slot ?? raw.tag);
    const veil = this.#veil(raw, look);
    const plain = () => this.#filtered(this.#drawn(raw, look, common, root), look);
    if (!veil) return plain();
    // What hides it lies around all of it, and has its place in the page.
    const { stack: _, ...rest } = common;
    const inside =
      veil.mask === "none"
        ? []
        : this.#filtered(this.#drawn(raw, look, { ...rest, opacity: 1, loose: true }, false), look);
    if (veil.cuts && inside.length > 0 && inside.every((one) => holds(veil.box, reachOf(one))))
      return plain();
    return inside.length > 0 || root ? [{ ...common, is: "box", look, kids: inside, ...veil }] : [];
  }

  #drawn(raw: RawBox, look: Look, common: Common, root: boolean): Draft[] {
    if (look.of("visibility") === "hidden" && raw.kids.length === 0) return [];
    if (raw.tag === "svg") {
      const cuts =
        look.of("overflow-x") !== "visible" && look.corners(raw.box).some((corner) => corner > 0);
      if (!cuts && !this.paints(look, raw.box)) return this.#art(raw, common);
      // It is a box too, with a ground of its own under the drawing, or round corners that cut it.
      const { stack: _, ...rest } = common;
      const kids = this.#art(raw, { ...rest, opacity: 1, loose: true });
      return [{ ...common, is: "box", look, kids, said: ["set", "set"] }];
    }
    if (raw.turned && !raw.image) return this.#askew(raw, raw.turned, look, common);
    const cut = this.#cutOf(raw, look);
    if (typeof cut === "object" && this.#isFill(raw, look))
      return this.#cut(cut, raw, look, common);
    if (raw.image) {
      const [, , width, height] = raw.box;
      if (width < 0.5 || height < 0.5) return [];
      if (raw.missing) {
        this.#odd("a picture that isn't there");
        return [];
      }
      const [filter = "", night] = look.tints.map((tint) =>
        tint.map(([change, amount]) => `${change}(${amount})`).join(" "),
      );
      if (night !== filter) this.#odd("a filter");
      const image = this.#picture({ source: raw.image, width, height, filter });
      // A small picture that isn't made larger lies in the middle of its room.
      const [wide = 0, high = 0] = raw.natural ?? [];
      const isSmall =
        /none|scale-down/.test(look.of("object-fit")) &&
        Math.min(wide, high) > 0 &&
        wide <= width &&
        high <= height &&
        !this.paints(look, raw.box);
      const box: Rect = [
        raw.box[0] + (width - wide) / 2,
        raw.box[1] + (height - high) / 2,
        ...([wide, high] as const),
      ];
      return [{ ...common, is: "box", look, kids: [], image, ...(isSmall && { box }) }];
    }
    const outlined = root ? undefined : this.#outlined(raw, look, common);
    if (outlined) return outlined;
    const room = this.room(look, raw.box);
    const before = this.#letters;
    const paint = look.letters(raw.box, this.#odd);
    if (paint) this.#letters = { paint, box: raw.box };
    const kids = raw.field ? this.#field(raw, look, room) : this.#kids(raw, look, room);
    this.#letters = before;
    if (root) return [{ ...common, is: "box", look, kids }];

    const visible = look.of("visibility") !== "hidden" && this.paints(look, raw.box);
    const clips = look.of("overflow-x") !== "visible";
    const [, , width, height] = raw.box;
    if (kids.length === 0) {
      return visible && width > 0.05 && height > 0.05 ? [{ ...common, is: "box", look, kids }] : [];
    }
    const [kid] = kids;
    const bare = room.every((side, at) => Math.abs(side - (raw.box[at] ?? 0)) < 0.05);
    if (!visible && kids.length === 1 && kid && bare && !kid.loose) {
      const same = (at: 1 | 3) => Math.abs(kid.box[at] - raw.box[at]) < 0.6;
      // A wrapper around one thing says how that thing is laid out, and is no layer of its own.
      const side = kid.is === "text" && same(1) && same(3) ? sideOf(kid, raw.box) : undefined;
      if (kid.is === "text" && side) {
        const { name: _, ...rest } = common;
        const { align: __, ...words } = kid;
        return [
          {
            ...words,
            ...rest,
            ...(side !== "LEFT" && { align: side }),
            ...(common.stack && { stack: wrapped(common.stack, kid.stack) }),
            opacity: kid.opacity * common.opacity,
            box: [raw.box[0], kid.box[1], width, kid.box[3]],
          },
        ];
      }
      const exact = [0, 2].every((at) => Math.abs((kid.box[at] ?? 0) - (raw.box[at] ?? 0)) < 0.6);
      if (kid.is !== "text" && exact && same(1) && same(3) && !clips) {
        const { grows, pushed, loose, stack } = common;
        const saidBoth = kid.said.map((own, at) => (own === "set" ? own : common.said[at])) as [
          Said,
          Said,
        ];
        return [
          {
            ...kid,
            grows,
            pushed,
            said: saidBoth,
            opacity: kid.opacity * common.opacity,
            ...(stack && { stack: wrapped(stack, kid.stack) }),
            ...(loose && { loose }),
          },
        ];
      }
    }
    return [{ ...common, is: "box", look, kids }];
  }

  /**
   * An empty box with a line that no frame of Figma has, as shapes: one with corners that are wider than
   * high, or a set of fields whose line stops where its legend stands.
   */
  #outlined(raw: RawBox, look: Look, common: Common): Draft[] | undefined {
    const legend =
      raw.tag === "fieldset" && raw.kids.find((kid) => kid.is === "box" && kid.tag === "legend");
    const label = legend && legend.is === "box" && legend.box[2] > 0.5 ? legend.box : undefined;
    const [left, top, width, height] = raw.box;
    const ovals = look.ovals(raw.box);
    if ((!ovals && !label) || width < 0.05 || height < 0.05) return undefined;
    const line = look.border(raw.box, () => {});
    const weights = look.borders();
    const isEven = new Set(weights.filter((weight) => weight > 0)).size <= 1;
    const { rings, soft } = look.shadows();
    if (!isEven || rings.length + soft.length > 0 || (line && line.paint.kind !== "solid"))
      return undefined;
    if (
      look.of("visibility") === "hidden" ||
      this.#kids(raw, look, this.room(look, raw.box)).length > 0
    )
      return undefined;
    // The line runs through the middle of its legend.
    const down = label ? Math.max(0, (label[3] - weights[0]) / 2) : 0;
    const box: Rect = [0, down, width, height - down];
    const corners =
      ovals ?? (look.corners(raw.box).map((corner) => [corner, corner]) as unknown as Ovals);
    const shape = (data: string, more: Pick<KitVector, "fills" | "stroke">): KitVector => {
      const subpaths = moved(data, [1, 0, 0, 1, 0, 0]);
      const bounds = boundsOf(subpaths);
      return {
        ...{ kind: "vector", name: more.fills ? "ground" : "line" },
        ...{ x: bounds.left, y: bounds.top, across: "FIXED", down: "FIXED" },
        ...{ width: bounds.right - bounds.left, height: bounds.bottom - bounds.top },
        paths: [
          {
            data: pathData(subpaths, -bounds.left, -bounds.top),
            rule: more.fills ? "NONZERO" : "NONE",
          },
        ],
        ...more,
      };
    };
    const fills = look.fills(raw.box, this.#odd);
    const weight = Math.max(...weights);
    const gap = label && ([label[0] - left, label[0] + label[2] - left] as const);
    const isSeen = line !== undefined && line.paint.kind === "solid" && line.paint.color[3] > 0;
    const parts = [
      ...(fills.length > 0 ? [shape(ovalPath(box, corners), { fills })] : []),
      ...(line && isSeen
        ? [
            shape(linePath(box, corners, weights, gap), {
              stroke: { ...line, weight, align: "CENTER" },
            }),
          ]
        : []),
    ];
    if (parts.length === 0) return [];
    return [{ ...common, box: [left, top, width, height], is: "art", parts, said: ["set", "set"] }];
  }

  /** The words of a block whose first line stands further in or out than the others, a text for each line. */
  #hanging(texts: readonly RawText[], look: Look): TextDraft[] {
    const rows: { middle: number; words: RawText[] }[] = [];
    for (const { lines, broken, ...text } of texts)
      for (const [at, line] of lines.entries()) {
        const middle = line[1] + line[3] / 2;
        const words: RawText = { ...text, text: broken?.[at] ?? text.text, lines: [line] };
        const row = rows.find((one) => Math.abs(one.middle - middle) < line[3] * 0.6);
        if (row) row.words.push(words);
        else rows.push({ middle, words: [words] });
      }
    return rows.flatMap(({ words }) => this.#paragraph(words, look) ?? []);
  }

  #kids(raw: RawBox, look: Look, room: Rect): Draft[] {
    const kids: Draft[] = [];
    const [marker, before, after] = ["marker", "before", "after"].map(
      (at) => `${raw.key}::${at}`,
    ) as [string, string, string];
    const flows = !/flex|grid/.test(look.of("display"));
    const plain = raw.kids.every((kid) => this.#isPlain(kid));
    const words = flows
      ? raw.kids.flatMap((kid) => (this.#isPlain(kid) ? this.#texts(kid) : [undefined]))
      : [];
    const spoken = words.filter((one) => !one || (one.lines.length > 0 && one.text.trim() !== ""));
    const [opens, closes] = [
      this.#spoken(before, spoken[0], true),
      this.#spoken(after, spoken.at(-1), false),
    ];
    /** Whether something that isn't one of the words stands in the first line or the last. */
    const isBroken = [opens ? "" : before, closes ? "" : after].some((key) => {
      if (!(key in this.#reading.pseudos)) return false;
      const own = this.look(key);
      return own.of("display").startsWith("inline") && !/absolute|fixed/.test(own.of("position"));
    });
    kids.push(...this.#pseudo(marker), ...(opens ? [] : this.#pseudo(before)));
    let run: (RawText | RawBox)[] = opens ? [opens] : [];
    const whole = plain && !(flows && isBroken);
    const indent = flows ? look.px("text-indent") : 0;
    const flush = () => {
      const texts = run.flatMap((kid) => this.#texts(kid));
      const level = Math.min(...run.map((kid) => this.#levelOf(kid)));
      const isApart = Number.isFinite(level) && level !== PLAIN;
      const stack = isApart && { stack: { level, closed: false } };
      run = [];
      if (Math.abs(indent) > 0.1) {
        kids.push(...this.#hanging(texts, look).map((text) => ({ ...text, ...stack })));
        return;
      }
      if (whole || texts.every(({ lines }) => lines.length <= 1)) {
        const text = this.#paragraph(texts, look, whole && flows ? room : undefined);
        if (text) kids.push({ ...text, ...stack });
        return;
      }
      // Text beside pictures and boxes, in several lines: a layer for each line.
      for (const { key, lines, broken = [] } of texts) {
        for (const [at, line] of lines.entries()) {
          const text = broken[at];
          const part = text && this.#paragraph([{ is: "text", key, text, lines: [line] }], look);
          if (part) kids.push({ ...part, ...stack });
        }
      }
    };
    for (const kid of raw.kids) {
      if (kid.is !== "text" && kid.is !== "box") continue;
      if (this.#isPlain(kid)) run.push(kid);
      else {
        flush();
        for (const piece of this.#pieces(kid as RawBox))
          kids.push(...this.draft(piece, false, this.#slots.get(raw.key)));
      }
    }
    if (closes) run.push(closes);
    flush();
    if (!closes) kids.push(...this.#pseudo(after));
    return kids;
  }

  /** An element that a line of text breaks in: a box on each line, with the words that stand there. */
  #pieces(raw: RawBox): RawBox[] {
    const { pieces: all, ...whole } = raw;
    const pieces = all && joined(all);
    if (!pieces || pieces.length < 2 || this.look(raw.key).of("display") !== "inline") return [raw];
    if (!raw.kids.every((kid) => this.#isPlain(kid))) {
      // One that shows nothing itself may break wherever it does.
      if (this.paints(this.look(raw.key), raw.box)) this.#odd("a box on several lines");
      return [raw];
    }
    const words = (raw.kids as (RawText | RawBox)[]).flatMap((kid) => this.#texts(kid));
    return pieces.map((box) => ({
      ...whole,
      box,
      kids: words.flatMap(({ lines, broken, ...text }): RawText[] =>
        lines.flatMap((line, at) => {
          const middle = line[1] + line[3] / 2;
          const [x, wide] = [line[0] + line[2] / 2, box[0] + box[2]];
          const isHere = middle > box[1] && middle < box[1] + box[3] && x > box[0] && x < wide;
          return isHere
            ? [{ is: "text", key: text.key, text: broken?.[at] ?? text.text, lines: [line] }]
            : [];
        }),
      ),
    }));
  }

  /** The words in a text field. */
  #field(raw: RawBox, look: Look, room: Rect): Draft[] {
    const { text, placeholder, width, height } = raw.field ?? {
      ...{ text: "", placeholder: false, width: 0, height: 0 },
    };
    const [x, y, wide, high] = room;
    const size = look.px("font-size");
    const area = raw.tag === "textarea";
    // Whatever the sheet says of the line, an <input> lays its words out in the font's own.
    const own = raw.tag === "input" ? null : (look.maybe("line-height") ?? null);
    const line = own ?? (height || size * 1.21);
    const lines = raw.field?.lines ?? 1;
    const top = area ? y : y + (high - line) / 2;
    const long = Math.min(width, wide);
    const align = look.of("text-align");
    const start =
      align === "center" ? x + (wide - long) / 2 : /right|end/.test(align) ? x + wide - long : x;
    const rects = Array.from(
      { length: lines },
      (_, at): Rect => [start, top + at * line, long, line],
    );
    const draft = this.#paragraph(
      [{ is: "text", key: raw.key, text, lines: rects }],
      look,
      room,
      own,
    );
    if (!draft) return [];
    const [run] = draft.runs;
    if (placeholder) {
      const colour = this.look(`${raw.key}::placeholder`).colour("color");
      // Some fields say what to write only when nothing else does.
      if (!colour) return [];
      if (run) run.fill = colour;
    }
    return [{ ...draft, said: ["full", "auto"], ...(!area && width > wide + 0.6 && { cut: 1 }) }];
  }

  /** The name of a picture. One that is shown in several sizes is kept in the largest. */
  #picture(picture: Picture): string {
    const same = ([, { source, filter }]: [string, Picture]) =>
      source === picture.source && filter === picture.filter;
    const [name = `${this.#names}-${this.pictures.size}`, before = picture] =
      [...this.pictures].find(same) ?? [];
    this.pictures.set(name, {
      ...picture,
      width: Math.max(picture.width, before.width),
      height: Math.max(picture.height, before.height),
    });
    return name;
  }

  /** The words that stand in an SVG. */
  #label(raw: RawLabel): TextDraft {
    if (raw.turned) this.#odd("turned words in a drawing");
    const look = this.look(raw.key);
    const run = this.#run(raw.key, raw.text);
    const { line: _, ...rest } = run;
    const fill = look.colour("fill");
    const opacity = raw.within.reduce((all, key) => all * this.look(key).opacity(), look.opacity());
    return {
      is: "text",
      name: this.#slots.get(raw.key) ?? "label",
      box: raw.box,
      ink: raw.box,
      said: ["auto", "auto"],
      grows: false,
      pushed: NONE,
      opacity,
      lines: 1,
      runs: [{ ...rest, size: run.size * raw.scale, ...(fill && { fill }) }],
      ...look.filtered(this.#odd),
    };
  }

  #art(raw: RawBox, common: Common): Draft[] {
    const [left, top, width, height] = raw.box;
    if (width < 0.05 || height < 0.05) return [];
    const all: ArtDraft["parts"] = [];
    /** What lies around the last part, from the outside in, with the parts in it. */
    const open: { by: string; parts: ArtDraft["parts"] }[] = [];
    for (const kid of raw.kids) {
      if (kid.is !== "shape" && kid.is !== "label") {
        open.length = 0;
        if (kid.is === "other") this.#odd(`a drawing with <${kid.tag}>`);
        else if (kid.is === "box") all.push(...this.draft(kid, false, raw.slot));
        continue;
      }
      const drawn = kid.is === "shape" ? this.#vectors(kid, left, top) : [this.#label(kid)];
      for (const part of drawn) {
        const veil = this.#partVeil(kid, "kind" in part ? inkOf(part, left, top) : part.box, raw);
        if (veil === "none") continue;
        const around = [...(veil ? [veil] : []), ...this.#groups(kid.within, raw.box)];
        const same = around.findIndex(({ by }, at) => open[at]?.by !== by);
        open.length = same < 0 ? around.length : same;
        for (const { by, cuts, mask, ...more } of around.slice(open.length)) {
          const plain = { ...this.#common(this.look(raw.key), raw.box, "drawing"), opacity: 1 };
          const art: ArtDraft = { ...plain, is: "art", parts: [] };
          const into = open.at(-1)?.parts ?? all;
          if (cuts || mask)
            into.push({
              ...plain,
              name: "place",
              is: "box",
              kids: [art],
              ...more,
              ...(cuts && { cuts }),
              ...(mask && { mask }),
            });
          else into.push(Object.assign(art, more));
          open.push({ by, parts: art.parts });
        }
        const parts = open.at(-1)?.parts ?? all;
        const before = parts.at(-1);
        // Lines that are drawn alike are one layer: an icon is then one thing to colour.
        const joined =
          before && "kind" in before && "kind" in part ? together(before, part) : undefined;
        if (joined) parts[parts.length - 1] = joined;
        else parts.push(part);
      }
    }
    if (all.length === 0) return [];
    const icon = /\blucide-([a-z\d-]+)/.exec(raw.classes ?? "")?.[1];
    const name = icon ? `icon ${icon}` : (raw.slot ?? "drawing");
    return [{ ...common, name, is: "art", parts: all, said: ["set", "set"] }];
  }

  /** The groups of a drawing whose filter gives all in them a shadow or a blur. */
  #groups(within: readonly string[], box: Rect): Around[] {
    return within.flatMap((key) => {
      const filtered = this.look(key).filtered(this.#odd);
      return has(filtered) ? [{ by: key, box, ...filtered }] : [];
    });
  }

  /** A shape of a drawing. Its fill and its line are two where only the line is open or in parts. */
  #vectors(shape: RawShape, left: number, top: number): KitVector[] {
    const look = this.look(shape.key);
    const [a, b, c, d, e, f] = shape.matrix;
    const subpaths = moved(shape.data, [a, b, c, d, e - left, f - top]);
    if (subpaths.length === 0) return [];
    const { left: x, top: y, right, bottom } = boundsOf(subpaths);
    const [width, height] = [right - x, bottom - y];
    const box: Rect = [x + left, y + top, width, height];
    const scale = Math.sqrt(Math.abs(a * d - b * c)) || 1;
    const plain = boundsOf(moved(shape.data, [1, 0, 0, 1, 0, 0]));
    const own: Rect = [plain.left, plain.top, plain.right - plain.left, plain.bottom - plain.top];

    const painted = (name: "fill" | "stroke") => {
      const id = /^url\("?#([^")]+)"?\)/.exec(look.of(name))?.[1];
      if (id !== undefined) {
        const gradient = this.#reading.gradients[id];
        const stop = (key: string) => new Look(this.#reading, this.#palette, key, look.tints);
        if (gradient) return svgGradient(gradient, stop, { own, box, matrix: shape.matrix });
        this.#odd("a pattern in a drawing");
        return undefined;
      }
      const solid = look.colour(name);
      const opacity = Number(look.of(`${name}-opacity`) || 1);
      return solid && opacity > 0.001 ? look.thin(solid, opacity) : undefined;
    };
    // A straight line has no inside, though the browser gives it the black that every shape begins with.
    const fill = subpaths.every(isStraight) ? undefined : painted("fill");
    const line = painted("stroke");
    const stretch = look.of("vector-effect") === "non-scaling-stroke" ? 1 : scale;
    const pen = look.px("stroke-width") * stretch;
    const drawn = line !== undefined && pen > 0;
    if (!fill && !drawn) return [];
    const opacity = shape.within.reduce(
      (all, key) => all * this.look(key).opacity(),
      look.opacity(),
    );
    const dashes = shape.dashes && {
      pattern: shape.dashes.pattern.map((dash) => dash * stretch),
      offset: shape.dashes.offset * stretch,
    };
    const cut = drawn && dashes ? dashed(subpaths, dashes) : undefined;
    const vector = (
      lines: readonly Subpath[],
      rule: KitPath["rule"],
      more: Pick<KitVector, "fills" | "stroke">,
    ): KitVector => {
      const at = boundsOf(lines);
      return {
        ...{ kind: "vector", name: "shape", across: "FIXED", down: "FIXED" },
        ...{ x: at.left, y: at.top, width: at.right - at.left, height: at.bottom - at.top },
        paths: [{ data: pathData(lines, -at.left, -at.top), rule }],
        ...(opacity < 0.999 && { opacity }),
        ...look.filtered(this.#odd),
        ...more,
      };
    };
    const [cap, join] = [look.of("stroke-linecap"), look.of("stroke-linejoin")];
    const stroke: KitStroke | undefined = drawn
      ? {
          ...{ paint: line, weight: pen, align: "CENTER" },
          cap: cap === "round" ? "ROUND" : cap === "square" ? "SQUARE" : "NONE",
          join: join === "round" ? "ROUND" : join === "bevel" ? "BEVEL" : "MITER",
          ...(dashes && !cut && { dash: dashes.pattern }),
        }
      : undefined;
    const rule = shape.rule ?? (look.of("fill-rule") === "evenodd" ? "EVENODD" : "NONZERO");
    // In Figma only what is closed has a fill, and a line that goes with it would close too.
    const isOpen = subpaths.some(({ closed }) => !closed);
    if (fill && stroke && !isOpen && !cut)
      return [vector(subpaths, rule, { fills: [fill], stroke })];
    if (fill && stroke && opacity < 0.999) this.#odd("a fill that shines through its line");
    const lines = cut ?? subpaths;
    return [
      ...(fill ? [vector(isOpen ? closeAll(subpaths) : subpaths, rule, { fills: [fill] })] : []),
      ...(stroke && lines.length > 0 ? [vector(lines, "NONE", { stroke })] : []),
    ];
  }

  /** What hides some of a part of a drawing that lies in the box `ink` of the page. "none" where it hides all. */
  #partVeil(
    { clips = [], mask }: Pick<RawShape, "clips" | "mask">,
    ink: Rect,
    raw: RawBox,
  ): Around | "none" | undefined {
    const [left, top, width, height] = raw.box;
    if (clips.includes("strange")) this.#odd("a clip path");
    if (mask === "strange") this.#odd("a mask");
    else if (mask) {
      const light = this.#light(mask, raw);
      if (light === "none") return light;
      if (light && clips.length > 0) this.#odd("a clip path");
      if (light) return { by: mask.key, box: raw.box, mask: light };
    }
    const own: Rect = [0, 0, width, height];
    const masks: Mask[] = [];
    let pane: Rect | undefined;
    for (const clip of clips) {
      if (clip === "strange") continue;
      if ("shapes" in clip) {
        const shapes = clip.shapes.map(({ data, matrix: [a, b, c, d, e, f], rule }) =>
          shapeMask(pathData(moved(data, [a, b, c, d, e - left, f - top])), rule, own),
        );
        masks.push(shapes.reduce((sum, one): Mask => ({ is: "either", of: [sum, one] })));
      } else pane = pane ? shared(pane, clip) : clip;
    }
    const needed = pane && !holds(pane, ink) ? pane : undefined;
    if (masks.length === 0) return needed && { by: needed.join(), box: needed, cuts: true };
    if (needed) {
      const [x, y, wide, high] = needed;
      const outline = pathData([rect(x - left, y - top, wide, high, 0)]);
      masks.push(shapeMask(outline, "NONZERO", own));
    }
    const all = masks.reduce((sum, one): Mask => ({ is: "both", of: [sum, one] }));
    return { by: JSON.stringify(clips), box: raw.box, mask: all };
  }

  /** A mask that is a drawing. Nothing when it lets through all there is, "none" when there is nothing in it. */
  #light({ key, kids }: RawMask, raw: RawBox): ArtDraft | "none" | undefined {
    const [draft] = this.#art(
      { is: "box", key: raw.key, tag: "svg", box: raw.box, kids },
      {
        ...this.#common(this.look(key), raw.box, "mask"),
        opacity: 1,
      },
    );
    if (draft?.is !== "art") return "none";
    const isLight = (part: ArtDraft["parts"][number]) =>
      "kind" in part &&
      !part.stroke &&
      part.fills?.every((fill) => fill.kind === "solid" && fill.color.every((one) => one > 0.99));
    return draft.parts.every(isLight) ? undefined : draft;
  }
}

/** The box of the page that a vector fills with its pen. */
function inkOf({ x, y, width, height, stroke }: KitVector, left: number, top: number): Rect {
  const pen = Number(stroke?.weight ?? 0);
  return [x + left - pen / 2, y + top - pen / 2, width + pen, height + pen];
}

/** How far something reaches on the page with all that is in it. Shadows don't count. */
function reachOf(draft: Draft): Rect {
  if (draft.is === "text") return draft.ink;
  const [left, top] = draft.box;
  if (draft.is === "art") {
    const reach = (part: ArtDraft["parts"][number]) =>
      "is" in part ? reachOf(part) : inkOf(part, left, top);
    return union([draft.box, ...draft.parts.map(reach)]);
  }
  if (draft.cuts || draft.mask || draft.look.of("overflow-x") !== "visible") return draft.box;
  return union([draft.box, ...draft.kids.map(reachOf)]);
}

/** Whether a box holds another, but for less than a pixel that nobody misses. */
const holds = ([x, y, width, height]: Rect, [left, top, wide, high]: Rect): boolean =>
  x <= left + 1 && y <= top + 1 && x + width >= left + wide - 1 && y + height >= top + high - 1;

type Four = readonly [number, number, number, number];
/** The corners of what lies in a box with these, so far from its top, right, bottom and left. */
const inner = ([a, b, c, d]: Four, [top, right, bottom, left]: Four): Four => [
  Math.max(0, a - Math.max(top, left)),
  Math.max(0, b - Math.max(top, right)),
  Math.max(0, c - Math.max(bottom, right)),
  Math.max(0, d - Math.max(bottom, left)),
];

/** Whether a line of a shape has nothing inside, whatever fills the shape. */
function isStraight(line: Subpath): boolean {
  const { left, top, right, bottom } = boundsOf([line]);
  const [first, ...rest] = line.segments;
  return (
    (rest.length === 0 && first?.kind === "line") || right - left < 0.01 || bottom - top < 0.01
  );
}

/** Where a path of a turned box lies in the plain box around it. */
function turnedShape(data: string, { matrix, size: [wide, high] }: Turned, box: Rect): Subpath[] {
  const [a, b, c, d] = matrix;
  const [x, y] = [(box[2] - a * wide - c * high) / 2, (box[3] - b * wide - d * high) / 2];
  return moved(data, [a, b, c, d, x, y]);
}
const turnedPath = (data: string, turned: Turned, box: Rect) =>
  pathData(turnedShape(data, turned, box));

/** What hides all of a box that isn't in a shape of it: a frame that cuts, or a mask. */
function veilOf(cut: Exclude<Cut, string>, box: Rect): Veil {
  const [x, y, width, height] = box;
  const pane = rectangleOf(cut);
  return pane
    ? { box: [pane[0] + x, pane[1] + y, pane[2], pane[3]], cuts: true }
    : { box, mask: shapeMask(cut.data, cut.rule, [0, 0, width, height]) };
}

/** What two boxes have in common. */
const shared = (a: Rect, b: Rect): Rect => {
  const [x, y] = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const right = Math.min(a[0] + a[2], b[0] + b[2]);
  const bottom = Math.min(a[1] + a[3], b[1] + b[3]);
  return [x, y, Math.max(0, right - x), Math.max(0, bottom - y)];
};

/** Two vectors as one, when they are drawn with the same pen and the same fill. */
function together(a: KitVector, b: KitVector): KitVector | undefined {
  const alike = (one: KitVector) => JSON.stringify([one.fills, one.stroke, one.opacity]);
  if (alike(a) !== alike(b) || has(a) || has(b)) return undefined;
  // A gradient runs across the box of its own shape.
  if (
    [...(a.fills ?? []), ...(a.stroke ? [a.stroke.paint] : [])].some(({ kind }) => kind !== "solid")
  )
    return undefined;
  // What is see-through shows where two shapes lie over one another.
  if (a.opacity !== undefined || (a.fills && a.paths.length > 0)) return undefined;
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  const width = Math.max(a.x + a.width, b.x + b.width) - x;
  const height = Math.max(a.y + a.height, b.y + b.height) - y;
  const shift = (one: KitVector) =>
    one.paths.map(({ data, rule }) => ({
      rule,
      data: pathData(moved(data, [1, 0, 0, 1, one.x - x, one.y - y])),
    }));
  return { ...a, x, y, width, height, paths: [...shift(a), ...shift(b)] };
}
