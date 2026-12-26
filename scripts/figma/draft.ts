/**
 * The first half of the way from a page to layers: what the reader saw becomes a tree of things to draw,
 * in the page's own coordinates, with what the sheet says of their sizes. place.ts then lays it out.
 */
import type { KitPaint, KitPath, KitRun, KitVector } from "../../apps/figma/src/kit.ts";
import { rect } from "../icons/geometry.ts";
import { type Cut, cropped, cutOf, rectangleOf } from "./clips.ts";
import { rgbaOf, shadowsOf } from "./colours.ts";
import { type Mask, maskOf, shapeMask } from "./masks.ts";
import type { Reading } from "./open.ts";
import { type Stack, stackOf, wrapped } from "./order.ts";
import { said } from "./page/props.ts";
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
import { Look, type Palette, svgGradient } from "./paints.ts";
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
  /** Shows nothing of its own, and hides of its content what lies outside it. */
  cuts?: true;
  /** Shows nothing of its own, and of its content only what the mask lets through: a drawing, where it is light. */
  mask?: Mask | ArtDraft;
}

/** What hides a part of something: a frame that cuts, or a mask. */
type Veil = Pick<BoxDraft, "box" | "cuts" | "mask">;
type PartVeil = Veil & { by: string };

export type Draft = TextDraft | ArtDraft | BoxDraft;

export interface Drafting {
  reading: Reading;
  palette: Palette;
  /** Hears what of the piece can't be shown as it is. */
  odd: (what: string) => void;
  /** What the names of its pictures begin with. */
  names?: string;
}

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

const familyOf = (css: string): KitRun["family"] => {
  const first = css.split(",")[0]?.trim().toLowerCase() ?? "";
  if (/mono|consolas|menlo|courier/.test(first)) return "mono";
  return /serif/.test(first) && !/sans/.test(first) ? "serif" : "sans";
};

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
  /** The part of the component that each element is, or is in. */
  readonly #slots = new Map<string, string>();
  /** The pictures it met: their names, and how large they are shown. */
  readonly pictures = new Map<string, { source: string; width: number; height: number }>();

  readonly #names: string;

  constructor({ reading, palette, odd, names = "picture" }: Drafting) {
    this.#names = names;
    this.#reading = reading;
    this.#palette = palette;
    this.#odd = odd;
  }

  look(key: string): Look {
    const look = this.#looks.get(key) ?? new Look(this.#reading, this.#palette, key);
    this.#looks.set(key, look);
    return look;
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
      opacity: Number(look.of("opacity") || 1),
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
    return {
      text,
      family: familyOf(look.of("font-family")),
      weight: Number(look.of("font-weight")) || 400,
      size,
      fill: look.colour("color") ?? { kind: "solid", color: [0, 0, 0, 0] },
      ...(look.of("font-style") !== "normal" && { italic: true as const }),
      ...(Math.abs(spacing) > 0.001 && { spacing }),
      ...(line !== undefined && { line }),
      ...this.#lined(this.look(lined)),
      ...(look.of("text-transform") === "uppercase" && { upper: true as const }),
      ...(sizeVariable && { sizeVariable }),
      ...(weightVariable && { weightVariable }),
    };
  }

  /** Text that is only text: no fill, no line, no picture in it. */
  #isPlain(kid: RawKid): kid is RawText | RawBox {
    if (kid.is === "text") return true;
    if (kid.is !== "box" || kid.field || kid.tag === "svg" || kid.image) return false;
    const look = this.look(kid.key);
    if (look.of("display") !== "inline" || /absolute|fixed/.test(look.of("position"))) return false;
    const sides = ["top", "right", "bottom", "left"] as const;
    if (sides.some((side) => look.px(`padding-${side}`) + look.px(`border-${side}-width`) > 0))
      return false;
    const apart = (side: "left" | "right") => Number.parseFloat(said(look.light, `margin-${side}`));
    if (Math.abs(apart("left")) + Math.abs(apart("right")) > 0.1) return false;
    if (look.colour("background-color") || look.of("background-image") !== "none") return false;
    if (this.#pseudos(kid.key).length > 0 || Number(look.of("opacity")) < 1) return false;
    return kid.kids.every((inner) => this.#isPlain(inner));
  }

  #texts(kid: RawText | RawBox): RawText[] {
    return kid.is === "text"
      ? [kid]
      : (kid.kids as (RawText | RawBox)[]).flatMap((k) => this.#texts(k));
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
      lines.map(([x, y, width, height], line): Rect => {
        const [first, last] = [
          at + line === 0,
          at === said.length - 1 && line === lines.length - 1,
        ];
        const [before, after] = [first ? lead : 0, last ? tail : 0];
        return [x + before, y, width - before - after, height];
      }),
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
    const align = of.of("text-align");
    const right = align === "right" || align === "end";
    const wrap = wraps[of.of("text-wrap-style")];
    return {
      is: "text",
      // The part it is, and not its words: Figma keeps what was changed on an instance when another
      // variant is chosen, for layers that have the same name in both.
      name: this.#slots.get(of.key) ?? "text",
      box: room ? [room[0], top, wide, height] : ink,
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
    };
  }

  /** Where the content of an element goes: its box without its lines and paddings. */
  room(look: Look, [x, y, width, height]: Rect): Rect {
    const side = (name: "top" | "right" | "bottom" | "left") =>
      look.px(`padding-${name}`) +
      (look.of(`border-${name}-style`) === "none" ? 0 : look.px(`border-${name}-width`));
    const [top, right, bottom, left] = [side("top"), side("right"), side("bottom"), side("left")];
    return [x + left, y + top, width - left - right, height - top - bottom];
  }

  #pseudos(key: string): string[] {
    return ["marker", "before", "after"]
      .map((which) => `${key}::${which}`)
      .filter((at) => at in this.#reading.pseudos);
  }

  /** A `::before` or `::after`. */
  #pseudo(key: string): Draft[] {
    const about = this.#reading.pseudos[key];
    if (!about) return [];
    const look = this.look(key);
    const { box, turned, words } = about;
    const [, , width, height] = box;
    const common = this.#common(look, box, key.replace(/^.*::/, ""));
    if (words && words.text.trim() !== "") {
      const { loose = key.endsWith("::marker") ? true : undefined, stack } = common;
      const room = this.room(look, box);
      // In a box that is wider than its words they lie at the side that the sheet says.
      const isWider =
        room[2] > union(words.lines)[2] + 0.6 && !/flex|grid/.test(look.of("display"));
      const text = this.#paragraph(
        [{ is: "text", key, text: words.text, lines: [...words.lines] }],
        look,
        isWider ? room : undefined,
      );
      if (!text) return [];
      if (this.paints(look, box)) return [{ ...common, is: "box", look, kids: [text] }];
      const isCut = look.of("overflow-x") !== "visible" && look.of("text-overflow") === "ellipsis";
      if (isCut && union(words.lines)[2] > room[2] + 0.6) text.cut = 1;
      return [{ ...text, ...(stack && { stack }), ...(loose && { loose }) }];
    }
    if (width < 0.05 || height < 0.05 || !this.paints(look, box)) return [];
    if (turned) return this.#turned(turned, box, look, common);
    return [{ ...common, is: "box", kids: [], look }];
  }

  /** A box without content that is turned, such as a small diamond: its shape as it stands there. */
  #turned({ matrix, size }: Turned, box: Rect, look: Look, common: Common): Draft[] {
    if (!this.paints(look, box)) return [];
    const [[a, b, c, d], [width, height]] = [matrix, size];
    const fills = look.fills(box, this.#odd);
    const border = look.border(box, this.#odd);
    const { rings, soft } = look.shadows();
    const corner = look.px("border-top-left-radius");
    const shape = (
      off: number,
      more: Pick<KitVector, "fills" | "stroke">,
    ): KitVector | undefined => {
      const [wide, high] = [width + 2 * off, height + 2 * off];
      const round = corner > 0 ? Math.max(0, corner + off) : 0;
      const outline = rect(-wide / 2, -high / 2, wide, high, round);
      const subpaths = moved(pathData([outline]), [a, b, c, d, box[2] / 2, box[3] / 2]);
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
    const weight = border?.weight ?? 0;
    const isUneven =
      typeof weight !== "number" || [...fills, border?.paint].some((one) => one?.kind === "linear");
    if (isUneven || soft.length > 0) this.#odd("a turned box");
    const parts = [
      ...rings
        .filter(({ inner }) => !inner)
        .map(({ spread, color, variable }) =>
          line(spread / 2, spread, { kind: "solid", color, ...(variable && { variable }) }),
        ),
      ...(fills.length > 0 ? [shape(0, { fills })] : []),
      ...(border && !isUneven ? [line(-Number(weight) / 2, Number(weight), border.paint)] : []),
    ].filter((part) => part !== undefined);
    return [{ ...common, is: "art", parts, said: ["set", "set"] }];
  }

  /** Whether a box shows anything by itself. */
  paints(look: Look, box: Rect): boolean {
    const deaf = () => {};
    const { soft, rings } = look.shadows();
    const line = look.border(box, deaf)?.paint;
    const { fills, patches } = look.ground(box, deaf);
    return (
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

  /** Lines glow a little in the dark, which is a filter that shows nothing by day and is hardly missed. */
  #filtered(look: Look): void {
    const shows = (css: string) =>
      (css.match(/[a-z-]+\((?:[^()]|\([^()]*\))*\)/g) ?? []).some((filter) => {
        const inside = /^drop-shadow\((.*)\)$/s.exec(filter)?.[1];
        const [shadow] = inside ? shadowsOf(inside) : [];
        return !shadow || rgbaOf(shadow.colour)[3] > 0.01;
      });
    if (shows(look.of("filter"))) this.#odd("a filter");
    else if (shows(look.dark("filter"))) this.#odd("a glow by night");
  }

  #strange(raw: RawBox, look: Look): void {
    if (raw.tag === "canvas") this.#odd("a canvas");
    if (raw.tag === "video" || raw.tag === "iframe") this.#odd(`a ${raw.tag}`);
    if (raw.turned && raw.kids.length > 0) this.#odd("a turned box");
    this.#filtered(look);
    if (look.of("mix-blend-mode") !== "normal") this.#odd("a blend mode");
    if (look.of("background-clip") === "text") this.#odd("letters with a gradient");
    if (look.of("writing-mode") !== "horizontal-tb") this.#odd("upright text");
    for (const what of raw.odd ?? []) this.#odd(what);
  }

  /** What a clip path leaves of an element. */
  #cutOf(look: Look, box: Rect): Cut {
    const clip = look.of("clip-path");
    return clip.startsWith("url") ? "whole" : cutOf(clip, box);
  }

  /** Whether an element is nothing but a fill, which then has the shape that it is cut to. */
  #isFill = (raw: RawBox, look: Look) =>
    raw.kids.length === 0 && raw.tag !== "svg" && !raw.image && !this.#hasEdge(look, raw.box);

  #mask(look: Look, box: Rect): Mask {
    const image = look.of("mask-image");
    if (image === "none" || image === "") return "all";
    const [x, y, width, height] = box;
    const side = (name: "top" | "right" | "bottom" | "left") =>
      look.of(`border-${name}-style`) === "none" ? 0 : look.px(`border-${name}-width`);
    const [top, right, bottom, left] = [side("top"), side("right"), side("bottom"), side("left")];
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
    );
    if (!mask) this.#odd("a mask");
    return mask ?? "all";
  }

  /** What hides a part of an element: a frame that cuts, where a rectangle is left of it, or a mask. */
  #veil(raw: RawBox, look: Look): Veil | undefined {
    const mask = this.#mask(look, raw.box);
    const cut = this.#cutOf(look, raw.box);
    if (cut === "strange") this.#odd("a clip path");
    if (typeof cut === "string" || this.#isFill(raw, look))
      return mask === "all" ? undefined : { box: raw.box, mask };
    const [x, y, width, height] = raw.box;
    const pane = rectangleOf(cut);
    if (pane && mask === "all")
      return { box: [pane[0] + x, pane[1] + y, pane[2], pane[3]], cuts: true };
    const shape = shapeMask(cut.data, cut.rule, [0, 0, width, height]);
    return { box: raw.box, mask: mask === "all" ? shape : { is: "both", of: [shape, mask] } };
  }

  /** What an element is as something to draw: often one thing, several when it is only a wrapper. */
  draft(raw: RawBox, root = false, part?: string): Draft[] {
    const look = this.look(raw.key);
    const own = raw.slot ?? part;
    if (own) this.#slots.set(raw.key, own);
    if (look.of("display") === "contents") {
      return raw.kids.flatMap((kid) => (kid.is === "box" ? this.draft(kid, false, own) : []));
    }
    this.#strange(raw, look);
    const common = this.#common(look, raw.box, raw.slot ?? raw.tag);
    const veil = this.#veil(raw, look);
    if (!veil) return this.#drawn(raw, look, common, root);
    // What hides it lies around all of it, and has its place in the page.
    const { stack: _, ...rest } = common;
    const inside =
      veil.mask === "none"
        ? []
        : this.#drawn(raw, look, { ...rest, opacity: 1, loose: true }, false);
    return inside.length > 0 || root ? [{ ...common, is: "box", look, kids: inside, ...veil }] : [];
  }

  #drawn(raw: RawBox, look: Look, common: Common, root: boolean): Draft[] {
    if (look.of("visibility") === "hidden" && raw.kids.length === 0) return [];
    if (raw.tag === "svg") return this.#art(raw, common);
    if (raw.turned && raw.kids.length === 0) return this.#turned(raw.turned, raw.box, look, common);
    const cut = this.#cutOf(look, raw.box);
    if (typeof cut === "object" && this.#isFill(raw, look))
      return this.#cut(cut, raw, look, common);
    if (raw.image) {
      const known = [...this.pictures].find(([, { source }]) => source === raw.image)?.[0];
      const name = known ?? `${this.#names}-${this.pictures.size}`;
      const [, , width, height] = raw.box;
      if (width < 0.5 || height < 0.5) return [];
      const before = this.pictures.get(name);
      this.pictures.set(name, {
        source: raw.image,
        width: Math.max(width, before?.width ?? 0),
        height: Math.max(height, before?.height ?? 0),
      });
      return [{ ...common, is: "box", look, kids: [], image: name }];
    }
    const room = this.room(look, raw.box);
    const kids = raw.field ? this.#field(raw, look, room) : this.#kids(raw, look, room);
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

  #kids(raw: RawBox, look: Look, room: Rect): Draft[] {
    const kids: Draft[] = [];
    const [marker, before, after] = ["marker", "before", "after"].map((at) => `${raw.key}::${at}`);
    kids.push(...this.#pseudo(marker as string), ...this.#pseudo(before as string));
    let run: (RawText | RawBox)[] = [];
    const whole = raw.kids.every((kid) => this.#isPlain(kid));
    const flows = !/flex|grid/.test(look.of("display"));
    const flush = () => {
      const texts = run.flatMap((kid) => this.#texts(kid));
      run = [];
      if (whole || texts.every(({ lines }) => lines.length <= 1)) {
        const text = this.#paragraph(texts, look, whole && flows ? room : undefined);
        if (text) kids.push(text);
        return;
      }
      // Text beside pictures and boxes, in several lines: a layer for each line.
      for (const { key, lines, broken = [] } of texts) {
        for (const [at, line] of lines.entries()) {
          const text = broken[at];
          const part = text && this.#paragraph([{ is: "text", key, text, lines: [line] }], look);
          if (part) kids.push(part);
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
    flush();
    kids.push(...this.#pseudo(after as string));
    return kids;
  }

  /** An element that a line of text breaks in: a box on each line, with the words that stand there. */
  #pieces(raw: RawBox): RawBox[] {
    const { pieces, ...whole } = raw;
    if (!pieces || this.look(raw.key).of("display") !== "inline") return [raw];
    if (!raw.kids.every((kid) => this.#isPlain(kid))) {
      this.#odd("a box on several lines");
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
    const colour = placeholder ? this.look(`${raw.key}::placeholder`).colour("color") : undefined;
    if (run && colour) run.fill = colour;
    return [{ ...draft, said: ["full", "auto"], ...(!area && width > wide + 0.6 && { cut: 1 }) }];
  }

  /** The words that stand in an SVG. */
  #label(raw: RawLabel): TextDraft | undefined {
    if (raw.turned) this.#odd("turned text in a drawing");
    const look = this.look(raw.key);
    const run = this.#run(raw.key, raw.text);
    const { line: _, ...rest } = run;
    const fill = look.colour("fill");
    const opacity = raw.within.reduce(
      (all, key) => all * Number(this.look(key).of("opacity") || 1),
      Number(look.of("opacity") || 1),
    );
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
    };
  }

  #art(raw: RawBox, common: Common): Draft[] {
    const [left, top, width, height] = raw.box;
    if (width < 0.05 || height < 0.05) return [];
    const all: ArtDraft["parts"] = [];
    /** What is hidden in part, by what hides it. */
    let hiding: { by: string; parts: ArtDraft["parts"] } | undefined;
    for (const kid of raw.kids) {
      if (kid.is !== "shape" && kid.is !== "label") {
        hiding = undefined;
        if (kid.is === "other") this.#odd(`a drawing with <${kid.tag}>`);
        else if (kid.is === "box") all.push(...this.draft(kid, false, raw.slot));
        continue;
      }
      const part = kid.is === "shape" ? this.#vector(kid, left, top) : this.#label(kid);
      if (!part) continue;
      const veil = this.#partVeil(kid, "kind" in part ? inkOf(part, left, top) : part.box, raw);
      if (veil && hiding?.by !== veil.by) {
        const plain = { ...this.#common(this.look(raw.key), raw.box, "drawing"), opacity: 1 };
        const art: ArtDraft = { ...plain, is: "art", parts: [] };
        const { by, ...hides } = veil;
        all.push({ ...plain, name: "place", is: "box", kids: [art], ...hides });
        hiding = { by, parts: art.parts };
      } else if (!veil) hiding = undefined;
      const parts = hiding?.parts ?? all;
      const before = parts.at(-1);
      // Lines that are drawn alike are one layer: an icon is then one thing to colour.
      const joined =
        before && "kind" in before && "kind" in part ? together(before, part) : undefined;
      if (joined) parts[parts.length - 1] = joined;
      else parts.push(part);
    }
    if (all.length === 0) return [];
    const icon = /\blucide-([a-z\d-]+)/.exec(raw.classes ?? "")?.[1];
    const name = icon ? `icon ${icon}` : (raw.slot ?? "drawing");
    return [{ ...common, name, is: "art", parts: all, said: ["set", "set"] }];
  }

  #vector(shape: RawShape, left: number, top: number): KitVector | undefined {
    const look = this.look(shape.key);
    const [a, b, c, d, e, f] = shape.matrix;
    const subpaths = moved(shape.data, [a, b, c, d, e - left, f - top]);
    if (subpaths.length === 0) return undefined;
    this.#filtered(look);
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
        if (gradient)
          return svgGradient(gradient, (key) => this.look(key), { own, box, matrix: shape.matrix });
        this.#odd("a pattern in a drawing");
        return undefined;
      }
      const solid = look.colour(name);
      const opacity = Number(look.of(`${name}-opacity`) || 1);
      return solid && opacity > 0.001 ? look.thin(solid, opacity) : undefined;
    };
    // A straight line has no inside, though the browser gives it the black that every shape begins with.
    const flat = width < 0.01 || height < 0.01;
    const fill = flat ? undefined : painted("fill");
    const line = painted("stroke");
    const stretch = look.of("vector-effect") === "non-scaling-stroke" ? 1 : scale;
    const pen = look.px("stroke-width") * stretch;
    const drawn = line !== undefined && pen > 0;
    if (!fill && !drawn) return undefined;
    const opacity = shape.within.reduce(
      (all, key) => all * Number(this.look(key).of("opacity") || 1),
      Number(look.of("opacity") || 1),
    );
    const dashes = shape.dashes && {
      pattern: shape.dashes.pattern.map((dash) => dash * stretch),
      offset: shape.dashes.offset * stretch,
    };
    const cut = drawn && dashes ? dashed(subpaths, dashes) : undefined;
    if (cut && fill) this.#odd("a line in parts around a fill");
    if (cut?.length === 0) return undefined;
    const lines = cut ?? subpaths;
    const at = boundsOf(lines);
    const cap = look.of("stroke-linecap");
    const join = look.of("stroke-linejoin");
    const rule = shape.rule ?? (look.of("fill-rule") === "evenodd" ? "EVENODD" : "NONZERO");
    // Only a line may stay open. A fill closes it, and then the line would close too.
    const open = subpaths.some(({ closed }) => !closed);
    if (fill && drawn && open) this.#odd("an open line with a fill");
    const paths: KitPath[] = [
      {
        data: pathData(fill && open ? closeAll(lines) : lines, -at.left, -at.top),
        rule: fill ? rule : "NONE",
      },
    ];
    return {
      kind: "vector",
      name: "shape",
      ...{ x: at.left, y: at.top, width: at.right - at.left, height: at.bottom - at.top },
      across: "FIXED",
      down: "FIXED",
      paths,
      ...(opacity < 0.999 && { opacity }),
      ...(fill && { fills: [fill] }),
      ...(drawn && {
        stroke: {
          paint: line,
          weight: pen,
          align: "CENTER" as const,
          cap:
            cap === "round"
              ? ("ROUND" as const)
              : cap === "square"
                ? ("SQUARE" as const)
                : ("NONE" as const),
          join:
            join === "round"
              ? ("ROUND" as const)
              : join === "bevel"
                ? ("BEVEL" as const)
                : ("MITER" as const),
          ...(dashes && !cut && { dash: dashes.pattern }),
        },
      }),
    };
  }

  /** What hides some of a part of a drawing that lies in the box `ink` of the page, with a word to tell it by. */
  #partVeil(
    { clips = [], mask }: Pick<RawShape, "clips" | "mask">,
    ink: Rect,
    raw: RawBox,
  ): PartVeil | undefined {
    const [left, top, width, height] = raw.box;
    if (clips.includes("strange")) this.#odd("a clip path");
    if (mask === "strange") this.#odd("a mask");
    else if (mask) {
      const light = this.#light(mask, raw);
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

  /** A mask that is a drawing. Nothing when it lets through all there is. */
  #light({ key, kids }: RawMask, raw: RawBox): ArtDraft | undefined {
    const [draft] = this.#art(
      { is: "box", key: raw.key, tag: "svg", box: raw.box, kids },
      {
        ...this.#common(this.look(key), raw.box, "mask"),
        opacity: 1,
      },
    );
    if (draft?.is !== "art") return undefined;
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

/** Whether a box holds another, but for less than a pixel that nobody misses. */
const holds = ([x, y, width, height]: Rect, [left, top, wide, high]: Rect): boolean =>
  x <= left + 1 && y <= top + 1 && x + width >= left + wide - 1 && y + height >= top + high - 1;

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
  if (alike(a) !== alike(b)) return undefined;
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
