import { type Define, gradientFill, inkAttributes, inkOf } from "./chart-export-paint.js";
import {
  boxPath,
  type Corners,
  identity,
  lengthOf,
  type Matrix,
  matrixText,
  multiply,
  type Rect,
  scaleOf,
  shapePath,
  short,
  splitValue,
  transformPath,
} from "./chart-export-path.js";

/** What a picture can have around the drawing. */
export type ChartExportPart = "title" | "legend";

export interface ChartToSvgOptions {
  /** What lies behind the chart: the card's colour or nothing. Default "card". */
  background?: "card" | "transparent" | undefined;
  /** What stands around the drawing. Default the title and the legend. */
  include?: readonly ChartExportPart[] | undefined;
  /** Where the numbers come from. With it, a line in small grey text stands below the drawing. */
  source?: string | undefined;
  /** The heading, and what the picture is called for screen readers. Default the chart's own name. */
  title?: string | undefined;
  /** How many times the size on the page the file is shown at. Nothing in the drawing changes. Default 1. */
  scale?: number | undefined;
}

const SVG = "http://www.w3.org/2000/svg";
/** Between the drawing and the edge, and between it and the words above and below. */
const PADDING = 24;
const GAP = 12;

const escaped: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
/** Text for XML, which has no control characters at all. */
const xml = (text: string) =>
  text
    // biome-ignore lint/suspicious/noControlCharactersInRegex: these are what makes a file unreadable
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "") // eslint-disable-line -- as said above
    .replace(/[&<>"]/g, (sign) => escaped[sign] as string);

/** A box with a scrollbar, and how much more there is in it than shows. */
interface Scroller {
  box: DOMRect;
  element: Element;
  across: number;
  down: number;
}

/** What a `clip-path` leaves of an element. */
interface Shape {
  path: string;
  evenOdd: boolean;
}

/** What an element's surroundings do to it. */
interface Place {
  /** How far the boxes around it are scrolled. */
  dx: number;
  dy: number;
  inside: readonly Element[];
  /** The part of the drawing that shows. */
  clip: Rect | null;
  /** What a `clipPath` around it leaves at most, which is as far as the drawing can go. */
  most: Rect | null;
  /** Whether a text that doesn't fit ends in an ellipsis. */
  cut: boolean;
  /** For what lies in something turned: the way from its own places to those of the drawing. */
  matrix: Matrix | null;
}

const start: Place = {
  dx: 0,
  dy: 0,
  inside: [],
  clip: null,
  most: null,
  cut: false,
  matrix: null,
};

const visible = (style: CSSStyleDeclaration) =>
  style.visibility !== "hidden" && style.visibility !== "collapse";
const hides = (overflow: string) => overflow === "hidden" || overflow === "clip";
/** The id in `url("#…")`, after which a colour may stand for when it isn't found, or in a link to a symbol. */
const idIn = (value: string | null | undefined) =>
  /^(?:url\(["']?[^#"')]*)?#([^"')]+)/.exec(value ?? "")?.[1];

function overlap(a: Rect | null, b: Rect): Rect {
  if (!a) return b;
  const [x, y] = [Math.max(a.x, b.x), Math.max(a.y, b.y)];
  return {
    x,
    y,
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y),
  };
}

/** What stays on the page: controls, and what shows only while somebody points at the chart. */
function stays(element: Element, legend: boolean): boolean {
  const slot = element.getAttribute("data-slot") ?? "";
  if (!legend && /(^|-)legend$/.test(slot)) return true;
  // The charts leave the same things out on paper, and say so in this class.
  if (/(^|[\s:])print:hidden(\s|$)/.test(element.getAttribute("class") ?? "")) return true;
  return (
    /^(input|select|textarea|script|style|template)$/i.test(element.tagName) ||
    /^(button|chart-tooltip|chart-legend-more|chart-export.*|announcer)$/.test(slot) ||
    /-(tooltip-box|toolbar|toggle)$/.test(slot) ||
    element.getAttribute("role") === "toolbar"
  );
}

/** Reads elements as the browser has laid them out, and writes the same as SVG. */
class Drawing {
  private readonly root: Element;
  private readonly page: Document;
  private readonly family: string;
  private readonly legend: boolean;
  private readonly prefix: string;
  private readonly defs = new Map<string, string>();
  private readonly scrollers: Scroller[] = [];
  private pen: CanvasRenderingContext2D | null | undefined;
  /** From where to where something is drawn. */
  left = Number.POSITIVE_INFINITY;
  top = Number.POSITIVE_INFINITY;
  right = Number.NEGATIVE_INFINITY;
  bottom = Number.NEGATIVE_INFINITY;

  constructor(root: Element, family: string, legend: boolean, prefix: string) {
    this.root = root;
    this.page = root.ownerDocument;
    this.family = family;
    this.legend = legend;
    this.prefix = prefix;
    // A chart with many rows scrolls. The picture has all of it, and what stands behind it moves on.
    for (const element of [root, ...root.querySelectorAll("*")]) {
      const across = element.scrollWidth - element.clientWidth;
      const down = element.scrollHeight - element.clientHeight;
      if (!(across > 1 || down > 1)) continue;
      const style = getComputedStyle(element);
      const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";
      const scroller = {
        element,
        box: element.getBoundingClientRect(),
        across: scrolls(style.overflowX) ? Math.max(0, across) : 0,
        down: scrolls(style.overflowY) ? Math.max(0, down) : 0,
      };
      if (scroller.across || scroller.down) this.scrollers.push(scroller);
    }
  }

  get definitions(): string {
    return [...this.defs].map(([body, id]) => body.replace(" ", ` id="${id}" `)).join("");
  }

  private readonly define: Define = (tag, attributes, inside) => {
    const body = `<${tag} ${attributes}>${inside}</${tag}>`;
    const id = this.defs.get(body) ?? `${this.prefix}-${this.defs.size + 1}`;
    this.defs.set(body, id);
    return id;
  };

  /** How far an element is from where it would be if nothing scrolled. */
  private shift({ left, top }: { left: number; top: number }, { dx, dy, inside }: Place) {
    let [x, y] = [dx, dy];
    for (const { element, box, across, down } of this.scrollers) {
      if (inside.includes(element)) continue;
      if (left >= box.right - 1) x += across;
      if (top >= box.bottom - 1) y += down;
    }
    return { x, y };
  }

  private at(box: DOMRect, place: Place): Rect {
    const { x, y } = this.shift(box, place);
    return { x: box.left + x, y: box.top + y, width: box.width, height: box.height };
  }

  /** Takes a piece into the picture, or the part of it that shows, or nothing. */
  private add(markup: string, box: Rect, { clip, most, matrix }: Place): string {
    const seen = overlap(clip, box);
    if (
      !markup ||
      (clip && (seen.width < Math.min(0.01, box.width) || seen.height < Math.min(0.01, box.height)))
    ) {
      return "";
    }
    if (clip && (box.x > clip.x + clip.width || box.x + box.width < clip.x)) return "";
    if (clip && (box.y > clip.y + clip.height || box.y + box.height < clip.y)) return "";
    const { x: left, y: top, width, height } = most ? overlap(most, seen) : seen;
    for (const [x, y] of [
      [left, top],
      [left + width, top],
      [left, top + height],
      [left + width, top + height],
    ] as const) {
      const { a, b, c, d, e, f } = matrix ?? identity;
      this.left = Math.min(this.left, a * x + c * y + e);
      this.right = Math.max(this.right, a * x + c * y + e);
      this.top = Math.min(this.top, b * x + d * y + f);
      this.bottom = Math.max(this.bottom, b * x + d * y + f);
    }
    const whole = box.width - seen.width < 0.5 && box.height - seen.height < 0.5;
    if (whole || !clip) return markup;
    return this.clipped(markup, boxPath(clip));
  }

  private clipped(markup: string, path: string, evenOdd = false): string {
    if (!markup) return "";
    const rule = evenOdd ? ' clip-rule="evenodd"' : "";
    const id = this.define(
      "clipPath",
      'clipPathUnits="userSpaceOnUse"',
      `<path d="${path}"${rule}/>`,
    );
    return `<g clip-path="url(#${id})">${markup}</g>`;
  }

  private cut(markup: string, shape: Shape | null): string {
    return shape ? this.clipped(markup, shape.path, shape.evenOdd) : markup;
  }

  draw(element: Element, place: Place = start): string {
    const style = getComputedStyle(element);
    if (
      style.display === "none" ||
      Number(style.opacity || 1) === 0 ||
      stays(element, this.legend)
    ) {
      return "";
    }
    const box = element.getBoundingClientRect();
    // Words for screen readers only.
    if (
      style.position === "absolute" &&
      box.width <= 1 &&
      box.height <= 1 &&
      hides(style.overflowX)
    ) {
      return "";
    }
    let markup: string;
    if (element.namespaceURI === SVG) markup = this.drawing(element, style, box, place);
    else {
      const turn = turnOf(style);
      markup = turn
        ? this.turned(element as HTMLElement, style, turn, place)
        : this.boxed(element, style, box, place);
    }
    if (markup) markup = this.faded(markup, style, box, place);
    const opacity = Number(style.opacity || 1);
    return markup && opacity < 1 ? `<g opacity="${short(opacity)}">${markup}</g>` : markup;
  }

  /** What a mask of one gradient leaves, as where a line runs out at an edge. */
  private faded(markup: string, style: CSSStyleDeclaration, box: DOMRect, place: Place): string {
    const [layer, ...more] = splitValue(style.maskImage ?? "");
    if (!layer || layer === "none" || more.length > 0) return markup;
    const own = this.at(box, place);
    // CSS goes by how solid the mask's colours are, and SVG by how light.
    const white = layer.replace(/rgba?\(\d+, \d+, \d+/g, (color) => color.replace(/\d+/g, "255"));
    const fill = gradientFill(white, own, undefined, this.define);
    if (!fill) return markup;
    const area = `x="${short(own.x)}" y="${short(own.y)}" width="${short(own.width)}" height="${short(own.height)}"`;
    const id = this.define("mask", `maskUnits="userSpaceOnUse" ${area}`, `<rect ${area}${fill}/>`);
    return `<g mask="url(#${id})">${markup}</g>`;
  }

  /**
   * Something turned or leaning. Its places can't be read, only how much room it takes, so it is put straight for a
   * moment. Nothing is painted in between.
   */
  private turned(
    element: HTMLElement,
    style: CSSStyleDeclaration,
    turn: Matrix,
    place: Place,
  ): string {
    const before = element.getAttribute("style");
    // A `translate` can stay: it moves the point that the rest turns about as well.
    const straight = ["transform", "rotate", "scale"];
    for (const name of ["transition", ...straight])
      element.style.setProperty(name, "none", "important");
    try {
      const box = element.getBoundingClientRect();
      const { x, y } = this.at(box, place);
      const [left = 0, top = 0] = style.transformOrigin
        .split(" ")
        .map((word) => Number.parseFloat(word));
      const [ox, oy] = [x + left, y + top];
      const whole = multiply(
        { ...identity, e: ox, f: oy },
        multiply(turn, { ...identity, e: -ox, f: -oy }),
      );
      const markup = this.boxed(element, style, box, {
        ...place,
        clip: null,
        most: null,
        matrix: multiply(place.matrix ?? identity, whole),
      });
      return markup && `<g transform="${matrixText(whole)}">${markup}</g>`;
    } finally {
      // The transition comes back last, or the browser would run one from straight to turned.
      for (const name of straight) element.style.removeProperty(name);
      const wanted = new Map(splitDeclarations(before).filter(([name]) => straight.includes(name)));
      for (const [name, value] of wanted) element.style.setProperty(name, value);
      element.getBoundingClientRect();
      if (before === null) element.removeAttribute("style");
      else element.setAttribute("style", before);
    }
  }

  private boxed(element: Element, style: CSSStyleDeclaration, box: DOMRect, place: Place): string {
    const own = this.at(box, place);
    const shown = visible(style);
    const scroller = this.scrollers.find((one) => one.element === element);
    const around = this.within(own, style, place, scroller !== undefined);
    let inside = around.place;
    if (scroller) {
      const back =
        style.direction === "rtl" ? scroller.across + element.scrollLeft : element.scrollLeft;
      inside = {
        ...inside,
        dx: place.dx + back,
        dy: place.dy + element.scrollTop,
        inside: [...place.inside, element],
      };
    }
    const cuts =
      style.textOverflow === "ellipsis" || !/^(none)?$/.test(style.webkitLineClamp ?? "");
    if (cuts) inside = { ...inside, cut: true };

    const tag = element.tagName.toLowerCase();
    let content: string;
    if (tag === "canvas" || tag === "img") content = this.picture(element, own, inside);
    else {
      const nodes = [...(element.shadowRoot ?? element).childNodes].map((node) => ({
        node,
        level: levelOf(node),
      }));
      content = nodes
        .sort((a, b) => a.level - b.level)
        .map(({ node }) => {
          if (node.nodeType === 1) return this.draw(node as Element, inside);
          return node.nodeType === 3 && shown ? this.words(node as Text, style, inside) : "";
        })
        .join("");
    }
    if (shown) {
      content =
        this.pseudo(element, "::before", own, style, inside) +
        content +
        this.pseudo(element, "::after", own, style, inside);
    }
    if (around.round) content = this.clipped(content, around.round);
    const markup = (shown ? this.box(own, style, around.self) : "") + content;
    return this.cut(markup, around.shape);
  }

  /** What an element cuts off: of its content by `overflow`, and of itself by `clip-path`. */
  private within(own: Rect, style: CSSStyleDeclaration, place: Place, scrolls: boolean) {
    let { clip } = place;
    let shape: Shape | null = null;
    const [, kind, inside = ""] = /^(inset|polygon)\(([\s\S]*)\)$/.exec(style.clipPath ?? "") ?? [];
    if (kind === "inset") {
      const sides = splitValue(inside.split(" round ")[0] ?? "", " ");
      const [top, right = top, bottom = top, left = right] = sides;
      const [t, r, b, l] = [
        lengthOf(top, own.height),
        lengthOf(right, own.width),
        lengthOf(bottom, own.height),
        lengthOf(left, own.width),
      ];
      const kept = {
        x: own.x + l,
        y: own.y + t,
        width: Math.max(0, own.width - l - r),
        height: Math.max(0, own.height - t - b),
      };
      clip = overlap(clip, kept);
    } else if (kind === "polygon") {
      const corners = splitValue(inside);
      const evenOdd = corners[0] === "evenodd";
      if (/^(evenodd|nonzero)$/.test(corners[0] ?? "")) corners.shift();
      const points = corners.map((corner) => {
        const [across, down] = splitValue(corner, " ");
        return `${short(own.x + lengthOf(across, own.width))} ${short(own.y + lengthOf(down, own.height))}`;
      });
      shape = { path: `M${points.join("L")}Z`, evenOdd };
    }
    const self = { ...place, clip };
    let round = "";
    if (!scrolls && (hides(style.overflowX) || hides(style.overflowY))) {
      const corners = cornersOf(style, own);
      if (corners.some(([across]) => across > 0)) round = boxPath(own, corners);
      const far = 1e5;
      const [x, y] = [hides(style.overflowX) ? 0 : far, hides(style.overflowY) ? 0 : far];
      clip = overlap(clip, {
        x: own.x - x,
        y: own.y - y,
        width: own.width + 2 * x,
        height: own.height + 2 * y,
      });
    }
    return { self, place: { ...place, clip }, shape, round };
  }

  /** Background, borders and the sharp shadows that stand for a second edge. */
  private box(own: Rect, style: CSSStyleDeclaration, place: Place): string {
    if (!(own.width > 0 || own.height > 0)) return "";
    const corners = cornersOf(style, own);
    const round = corners.some(([across, down]) => across > 0 && down > 0);
    /** The box drawn smaller by so much on every side. */
    const shape = (by: number, rest: string) => {
      const { x, y } = { x: own.x + by, y: own.y + by };
      const [width, height] = [own.width - 2 * by, own.height - 2 * by];
      if (!(width > 0 && height > 0)) return "";
      const whole = {
        x: own.x - Math.max(0, -by),
        y: own.y - Math.max(0, -by),
        width: own.width + 2 * Math.max(0, -by),
        height: own.height + 2 * Math.max(0, -by),
      };
      const markup = round
        ? `<path d="${boxPath(
            { x, y, width, height },
            corners.map(([a, b]) => [a && Math.max(0, a - by), b && Math.max(0, b - by)] as const),
          )}"${rest}/>`
        : `<rect x="${short(x)}" y="${short(y)}" width="${short(width)}" height="${short(height)}"${rest}/>`;
      return this.add(markup, whole, place);
    };

    const sides = (["Top", "Right", "Bottom", "Left"] as const).map((side) => {
      const line = style[`border${side}Style`];
      const width =
        !line || line === "none" || line === "hidden"
          ? 0
          : Number.parseFloat(style[`border${side}Width`]) || 0;
      const color = style[`border${side}Color`];
      return { line, width, seen: width > 0 && inkOf(color).alpha > 0, color };
    });
    const [top, right, bottom, left] = sides as [
      (typeof sides)[number],
      (typeof sides)[number],
      (typeof sides)[number],
      (typeof sides)[number],
    ];
    const rings = splitValue(style.boxShadow ?? "").flatMap((shadow) => {
      const [text, x, y, blur, spread] =
        /(-?[\d.e-]+)px (-?[\d.e-]+)px ([\d.e-]+)px (-?[\d.e-]+)px/.exec(shadow) ?? [];
      const color = text ? shadow.replace(text, "").replace("inset", "").trim() : "";
      const width = Number(spread);
      const sharp = text && !Number(x) && !Number(y) && !Number(blur) && width > 0;
      return sharp && inkOf(color).alpha > 0
        ? [{ color, width, inset: /\binset\b/.test(shadow) }]
        : [];
    });
    const ring = (inset: boolean) =>
      rings
        .filter((one) => one.inset === inset)
        .reverse()
        .map(({ color, width }) =>
          shape(
            inset ? width / 2 : -width / 2,
            ` fill="none"${inkAttributes("stroke", color)} stroke-width="${short(width)}"`,
          ),
        )
        .join("");

    const background = style.backgroundColor ?? "";
    const layers =
      style.backgroundImage && style.backgroundImage !== "none"
        ? splitValue(style.backgroundImage)
        : [];
    const sizes = splitValue(style.backgroundSize ?? "");
    const padded = {
      x: own.x + left.width,
      y: own.y + top.width,
      width: own.width - left.width - right.width,
      height: own.height - top.width - bottom.width,
    };
    const fills = layers
      .map((layer, i) => gradientFill(layer, padded, sizes[i % (sizes.length || 1)], this.define))
      .reverse();

    let edges = "";
    const shown = sides.filter((side) => side.seen);
    const [one] = shown;
    const alike = shown.every(
      (side) => side.width === one?.width && side.color === one.color && side.line === one.line,
    );
    if (one && alike && round && shown.length < 4) {
      // An arc is the round corners of a box that is open on a side.
      const half = (side: typeof top) => (side.seen ? side.width / 2 : 0);
      const path = boxPath(
        {
          x: own.x + half(left),
          y: own.y + half(top),
          width: own.width - half(left) - half(right),
          height: own.height - half(top) - half(bottom),
        },
        corners.map(([a, b]) => [Math.max(0, a - half(one)), Math.max(0, b - half(one))] as const),
        sides.map((side) => side.seen),
      );
      edges = this.add(
        path &&
          `<path d="${path}" fill="none"${inkAttributes("stroke", one.color)} stroke-width="${short(one.width)}"${dashes(one.line, one.width)}/>`,
        own,
        place,
      );
    } else if (alike && shown.length === 4) {
      edges = shape(
        top.width / 2,
        ` fill="none"${inkAttributes("stroke", top.color)} stroke-width="${short(top.width)}"${dashes(top.line, top.width)}`,
      );
    } else {
      const { x, y, width, height } = own;
      const lines = [
        { side: top, from: [x, y + top.width / 2], to: [x + width, y + top.width / 2] },
        {
          side: right,
          from: [x + width - right.width / 2, y],
          to: [x + width - right.width / 2, y + height],
        },
        {
          side: bottom,
          from: [x, y + height - bottom.width / 2],
          to: [x + width, y + height - bottom.width / 2],
        },
        { side: left, from: [x + left.width / 2, y], to: [x + left.width / 2, y + height] },
      ] as const;
      for (const { side, from, to } of lines) {
        if (!side.seen) continue;
        const path = `M${short(from[0])} ${short(from[1])}L${short(to[0])} ${short(to[1])}`;
        edges += this.add(
          `<path d="${path}" fill="none"${inkAttributes("stroke", side.color)} stroke-width="${short(side.width)}"${dashes(side.line, side.width)}/>`,
          own,
          place,
        );
      }
    }
    return [
      ring(false),
      inkOf(background).alpha > 0 ? shape(0, inkAttributes("fill", background)) : "",
      ...fills.map((fill) => (fill ? shape(0, fill) : "")),
      ring(true),
      edges,
    ].join("");
  }

  /** `::before` and `::after` have no box that a script could ask for, but those with a size and a place say both. */
  private pseudo(
    element: Element,
    which: string,
    own: Rect,
    around: CSSStyleDeclaration,
    place: Place,
  ): string {
    const style = getComputedStyle(element, which);
    const opacity = Number(style.opacity || 1);
    if (
      !style.content ||
      /^(none|normal)$/.test(style.content) ||
      style.display === "none" ||
      !visible(style) ||
      opacity === 0
    ) {
      return "";
    }
    const [width, height] = [Number.parseFloat(style.width), Number.parseFloat(style.height)];
    if (!(width > 0 && height > 0)) return "";
    const px = (value: string) => Number.parseFloat(value) || 0;
    let x = own.x + px(around.borderLeftWidth);
    let y = own.y + px(around.borderTopWidth);
    if (style.position === "absolute") {
      x += px(style.left);
      y += px(style.top);
    } else {
      // The first or the last in its line, from whichever side that runs.
      const last = which === "::after" && element.hasChildNodes();
      if (last === (around.direction === "rtl")) x += px(around.paddingLeft) + px(style.marginLeft);
      else {
        const right = [around.borderRightWidth, around.paddingRight, style.marginRight];
        x = own.x + own.width - width - right.reduce((sum, value) => sum + px(value), 0);
      }
      // At the top of a row, and in the middle of one that centres what is in it, or of a line of text.
      if (/flex/.test(around.display) && !/center/.test(around.alignItems)) {
        y += px(around.paddingTop) + px(style.marginTop);
      } else y = own.y + (own.height - height) / 2;
    }
    const box = { x, y, width, height };
    const { self, shape } = this.within(box, style, place, false);
    const markup = this.cut(this.box(box, style, self), shape);
    return markup && opacity < 1 ? `<g opacity="${short(opacity)}">${markup}</g>` : markup;
  }

  /** The letters' height in a font, of which a line's box is made. */
  private ascent(style: CSSStyleDeclaration): number {
    this.pen ??= this.page.createElement("canvas").getContext?.("2d") ?? null;
    if (!this.pen) return 0.8;
    this.pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = this.pen.measureText("x");
    return up > 0 ? up / (up + down) : 0.8;
  }

  private font(style: CSSStyleDeclaration): string {
    const { fontFamily, fontSize, fontWeight, fontStyle, letterSpacing, fontVariantNumeric } =
      style;
    return [
      fontFamily && fontFamily !== this.family ? ` font-family="${xml(fontFamily)}"` : "",
      ` font-size="${short(Number.parseFloat(fontSize) || 16)}"`,
      fontWeight && fontWeight !== "400" ? ` font-weight="${fontWeight}"` : "",
      fontStyle && fontStyle !== "normal" ? ` font-style="${fontStyle}"` : "",
      Number.parseFloat(letterSpacing) ? ` letter-spacing="${letterSpacing}"` : "",
      fontVariantNumeric && fontVariantNumeric !== "normal"
        ? ` style="font-variant-numeric:${fontVariantNumeric}"`
        : "",
    ].join("");
  }

  /** A text in the lines the browser has broken it into, each as wide as it is on the page, whatever font opens it. */
  private words(node: Text, style: CSSStyleDeclaration, place: Place): string {
    const { data } = node;
    const { clip } = place;
    // A number without room has a box of no height around it.
    if (!data.trim() || (clip && Math.min(clip.width, clip.height) < 0.5)) return "";
    const range = this.page.createRange();
    const rectOf = (from: number, to: number) => {
      range.setStart(node, from);
      range.setEnd(node, to);
      return range.getBoundingClientRect();
    };
    const upright = /^(vertical|sideways)/.test(style.writingMode ?? "");
    const keeps = /^pre/.test(style.whiteSpace ?? "");
    // The spaces at a line's ends have no width on the page, or one that isn't the words'.
    const trimmed = (from: number, to: number): [number, number] => {
      let [a, b] = [from, to];
      if (!keeps) {
        while (a < b && /\s/.test(data[a] as string)) a++;
        while (b > a && /\s/.test(data[b - 1] as string)) b--;
      }
      return [a, b];
    };

    const lines: [number, number][] = [];
    range.selectNodeContents(node);
    if (range.getClientRects().length <= 1 || upright) lines.push(trimmed(0, data.length));
    else {
      let from = 0;
      let last: DOMRect | null = null;
      for (let i = 0; i < data.length; i++) {
        // The second half of an emoji belongs to the first.
        if (/[\udc00-\udfff]/.test(data[i] as string)) continue;
        const box = rectOf(i, i + 1);
        if (!(box.width > 0)) continue;
        if (last && Math.abs(box.top - last.top) > last.height / 2) {
          lines.push(trimmed(from, i));
          from = i;
        }
        last = box;
      }
      lines.push(trimmed(from, data.length));
    }

    const size = Number.parseFloat(style.fontSize) || 16;
    const rtl = style.direction === "rtl";
    const paint = inkAttributes("fill", style.color);
    const struck = /line-through/.test(style.textDecorationLine ?? "")
      ? ' text-decoration="line-through"'
      : "";
    const out: { text: string; box: Rect; whole: boolean; back: boolean }[] = [];
    let dropped = false;
    for (const [from, to] of lines) {
      if (from >= to) continue;
      const box = this.at(rectOf(from, to), place);
      const middle = box.y + box.height / 2;
      if (clip && (middle < clip.y || middle > clip.y + clip.height)) {
        dropped = true;
        continue;
      }
      let text = data.slice(from, to);
      let whole = true;
      // Beside others in its line, a text may run the other way than one that stands alone would.
      const [first, last] = [rectOf(from, from + 1).left, rectOf(to - 1, to).left];
      let back = first === last ? rtl : last < first;
      const over = clip ? Math.max(clip.x - box.x, box.x + box.width - clip.x - clip.width) : 0;
      if (clip && over > 0.5 && place.cut) {
        // As much as fits beside the ellipsis.
        let end = to;
        const room = clip.width - size * 0.9;
        while (end > from && rectOf(from, end).width > room) end--;
        // Not the first half of an emoji without its second.
        if (/[\ud800-\udbff]/.test(data[end - 1] as string)) end--;
        // Dots that say nothing are worse than nothing.
        if (end === from) continue;
        text = `${data.slice(from, end).trimEnd()}…`;
        whole = false;
        back = rtl;
        const width = Math.min(clip.width, rectOf(from, end).width + size * 0.9);
        box.x = rtl ? clip.x + clip.width - width : Math.max(box.x, clip.x);
        box.width = width;
      }
      out.push({ text: keeps ? text : text.replace(/\s+/g, " "), box, whole, back });
    }
    const end = out[out.length - 1];
    if (dropped && place.cut && end) {
      end.text = `${end.text}…`;
      end.whole = false;
    }

    return out
      .map(({ text, box, whole, back }) => {
        const words =
          style.textTransform === "uppercase"
            ? text.toUpperCase()
            : style.textTransform === "lowercase"
              ? text.toLowerCase()
              : style.textTransform === "capitalize"
                ? text.replace(/(^|\s)\S/g, (sign) => sign.toUpperCase())
                : text;
        const long = upright ? box.height : box.width;
        const width =
          whole && long > 0 ? ` textLength="${short(long)}" lengthAdjust="spacingAndGlyphs"` : "";
        const up = this.ascent(style);
        const where = upright
          ? ` transform="translate(${short(box.x + box.width * (1 - up))} ${short(box.y)}) rotate(90)"`
          : ` x="${short(back ? box.x + box.width : box.x)}" y="${short(box.y + box.height * up)}"`;
        const way = back && !upright ? ' direction="rtl"' : "";
        const kept = keeps ? ' xml:space="preserve"' : "";
        return this.add(
          `<text${where}${this.font(style)}${paint}${struck}${way}${kept}${width}>${xml(words)}</text>`,
          box,
          { ...place, clip: null },
        );
      })
      .join("");
  }

  /** A canvas of a chart with thousands of marks, or a picture. One from another site can't be read, and is left out. */
  private picture(element: Element, own: Rect, place: Place): string {
    if (!(own.width > 0 && own.height > 0)) return "";
    let canvas = element as HTMLCanvasElement;
    if (element.tagName.toLowerCase() === "img") {
      const image = element as HTMLImageElement;
      canvas = this.page.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      if (canvas.width > 0) canvas.getContext("2d")?.drawImage(image, 0, 0);
    }
    try {
      const markup = `<image x="${short(own.x)}" y="${short(own.y)}" width="${short(own.width)}" height="${short(own.height)}" preserveAspectRatio="none" href="${canvas.toDataURL()}"/>`;
      const corners = cornersOf(getComputedStyle(element), own);
      const round = corners.some(([across]) => across > 0);
      return this.add(round ? this.clipped(markup, boxPath(own, corners)) : markup, own, place);
    } catch {
      return "";
    }
  }

  /** An element of an SVG on the page. */
  private drawing(
    element: Element,
    style: CSSStyleDeclaration,
    box: DOMRect,
    place: Place,
  ): string {
    const tag = element.tagName.toLowerCase();
    const own = this.at(box, place);
    const cut = this.cutter(element, style, box, place);
    const kept = cut?.most ? { ...place, most: overlap(place.most, cut.most) } : place;
    let markup: string;
    if (/^(svg|g|a|switch|foreignobject)$/.test(tag)) {
      const outer = tag === "svg" || tag === "foreignobject";
      const around = this.within(
        own,
        outer ? style : ({ clipPath: style.clipPath } as CSSStyleDeclaration),
        kept,
        false,
      );
      markup = [...element.children].map((child) => this.draw(child, around.place)).join("");
      markup = this.cut(markup, around.shape);
    } else {
      const seen = (element as SVGGraphicsElement).getScreenCTM?.();
      if (!seen || !visible(style)) return "";
      const { x, y } = this.shift(box, place);
      const { a, b, c, d } = seen;
      const matrix = { a, b, c, d, e: seen.e + x, f: seen.f + y };
      if (tag === "text") return this.text(element as SVGTextElement, style, matrix, own, kept);
      const lines =
        style.stroke && style.stroke !== "none" ? Number.parseFloat(style.strokeWidth) || 0 : 0;
      const edge =
        (lines * (style.vectorEffect === "non-scaling-stroke" ? 1 : scaleOf(matrix))) / 2;
      const room = {
        x: own.x - edge,
        y: own.y - edge,
        width: own.width + 2 * edge,
        height: own.height + 2 * edge,
      };
      const drawn =
        tag === "use" ? this.use(element, style, matrix) : this.shape(element, style, matrix);
      markup = this.add(drawn, room, kept);
    }
    return cut ? this.clipped(markup, cut.path) : markup;
  }

  /** What a `<clipPath>` leaves of an element: its shapes, and the box around them. */
  private cutter(element: Element, style: CSSStyleDeclaration, box: DOMRect, place: Place) {
    const id = idIn(style.clipPath);
    const found = id && this.find(id);
    const to = (element as SVGGraphicsElement).getScreenCTM?.();
    if (!found || !to) return null;
    const { x, y } = this.shift(box, place);
    const matrix = { a: to.a, b: to.b, c: to.c, d: to.d, e: to.e + x, f: to.f + y };
    let [left, top, right, bottom] = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
    const path = [...found.children]
      .map((child) => {
        const whole = multiply(matrix, ownMatrix(child));
        const own = (child as SVGGraphicsElement).getBBox?.();
        for (const [px, py] of own
          ? [
              [own.x, own.y],
              [own.x + own.width, own.y],
              [own.x, own.y + own.height],
              [own.x + own.width, own.y + own.height],
            ]
          : []) {
          const [ax, ay] = [
            whole.a * (px ?? 0) + whole.c * (py ?? 0) + whole.e,
            whole.b * (px ?? 0) + whole.d * (py ?? 0) + whole.f,
          ];
          [left, right] = [Math.min(left, ax), Math.max(right, ax)];
          [top, bottom] = [Math.min(top, ay), Math.max(bottom, ay)];
        }
        return transformPath(shapePath(child, getComputedStyle(child)), whole);
      })
      .join("");
    const most =
      right > left && bottom > top
        ? { x: left, y: top, width: right - left, height: bottom - top }
        : null;
    return { path, most };
  }

  private find(id: string): Element | null {
    const root = this.root.getRootNode() as Document | ShadowRoot;
    return root.getElementById?.(id) ?? this.page.getElementById(id);
  }

  /** A shape as a path in the picture's own pixels. */
  private shape(element: Element, style: ShapeStyle, matrix: Matrix, line?: string): string {
    const path = transformPath(shapePath(element, style as CSSStyleDeclaration), matrix);
    if (!path) return "";
    const scale = style.vectorEffect === "non-scaling-stroke" ? 1 : scaleOf(matrix);
    const width = (Number.parseFloat(style.strokeWidth) || 0) * scale;
    const paint = (what: "fill" | "stroke", value: string, opacity: string) => {
      const id = idIn(value);
      if (id) return ` ${what}="${this.server(id, matrix)}"`;
      // The heads of an arrow take the colour of its line.
      return inkAttributes(
        what,
        value === "context-stroke" && line ? line : value,
        Number(opacity || 1),
      );
    };
    const stroked = width > 0 && style.stroke && style.stroke !== "none";
    const dash =
      stroked && style.strokeDasharray && style.strokeDasharray !== "none"
        ? style.strokeDasharray
            .split(/[\s,]+/)
            .map((part) => short(Number.parseFloat(part) * scale))
        : [];
    const counted = element.getAttribute("pathLength");
    const markers = stroked
      ? (["Start", "Mid", "End"] as const)
          .map((end) => {
            const id = idIn(style[`marker${end}`]);
            const head = id && this.marker(id, scaleOf(matrix), style.stroke);
            return head ? ` marker-${end.toLowerCase()}="url(#${head})"` : "";
          })
          .join("")
      : "";
    // Nothing is inside of a line, but some programs show a trace of its fill.
    const filled = element.tagName.toLowerCase() === "line" ? "none" : style.fill || "#000000";
    return `<path d="${path}"${paint("fill", filled, style.fillOpacity)}${
      style.fillRule === "evenodd" ? ' fill-rule="evenodd"' : ""
    }${
      stroked
        ? `${paint("stroke", style.stroke, style.strokeOpacity)} stroke-width="${short(width)}"${
            /^(round|square)$/.test(style.strokeLinecap)
              ? ` stroke-linecap="${style.strokeLinecap}"`
              : ""
          }${/^(round|bevel)$/.test(style.strokeLinejoin) ? ` stroke-linejoin="${style.strokeLinejoin}"` : ""}${
            dash.length > 0
              ? ` stroke-dasharray="${dash.join(" ")}"${counted ? ` pathLength="${counted}"` : ""}${
                  Number.parseFloat(style.strokeDashoffset)
                    ? ` stroke-dashoffset="${short(Number.parseFloat(style.strokeDashoffset) * scale)}"`
                    : ""
                }`
              : ""
          }${/^stroke/.test(style.paintOrder ?? "") ? ' paint-order="stroke"' : ""}${markers}`
        : ""
    }/>`;
  }

  /** A gradient or a pattern that a shape names, with its colours worked out. */
  private server(id: string, matrix: Matrix): string {
    const found = this.find(id);
    if (!found) return "none";
    const tag = found.tagName;
    const pattern = tag.toLowerCase() === "pattern";
    const copy = (names: readonly string[]) =>
      names
        .flatMap((name) => {
          const value = found.getAttribute(name);
          return value === null ? [] : [` ${name}="${xml(value)}"`];
        })
        .join("");
    const units = pattern ? "patternUnits" : "gradientUnits";
    const free = found.getAttribute(units) === "userSpaceOnUse";
    const own = (found as unknown as { [name: string]: SVGAnimatedTransformList | undefined })[
      pattern ? "patternTransform" : "gradientTransform"
    ];
    const turn = consolidated(own);
    const whole = free ? multiply(matrix, turn) : turn;
    const transform =
      matrixText(whole) === matrixText(identity)
        ? ""
        : ` ${pattern ? "patternTransform" : "gradientTransform"}="${matrixText(whole)}"`;
    if (pattern) {
      const inside = [...found.children]
        .map((child) => this.shape(child, getComputedStyle(child), ownMatrix(child)))
        .join("");
      const all = copy(["patternUnits", "x", "y", "width", "height", "viewBox"]).trim();
      return `url(#${this.define("pattern", all + transform, inside)})`;
    }
    const stops = [...found.children]
      .map((stop) => {
        const { stopColor, stopOpacity } = getComputedStyle(stop);
        const { color, alpha } = inkOf(stopColor);
        return `<stop offset="${xml(stop.getAttribute("offset") ?? "0")}" stop-color="${color === "none" ? "#000000" : color}" stop-opacity="${short(alpha * Number(stopOpacity || 1))}"/>`;
      })
      .join("");
    const all = copy([
      "gradientUnits",
      "x1",
      "y1",
      "x2",
      "y2",
      "cx",
      "cy",
      "r",
      "fx",
      "fy",
      "spreadMethod",
    ]).trim();
    return `url(#${this.define(tag, all + transform, stops)})`;
  }

  private marker(id: string, scale: number, line: string): string | null {
    const found = this.find(id);
    if (!found) return null;
    const free = found.getAttribute("markerUnits") === "userSpaceOnUse";
    const all = [
      "viewBox",
      "refX",
      "refY",
      "markerWidth",
      "markerHeight",
      "markerUnits",
      "orient",
    ].flatMap((name) => {
      const value = found.getAttribute(name);
      if (value === null) return [];
      return [
        `${name}="${free && /^markerW|^markerH/.test(name) ? short(Number(value) * scale) : xml(value)}"`,
      ];
    });
    const inside = [...found.children]
      .map((child) => this.shape(child, getComputedStyle(child), ownMatrix(child), line))
      .join("");
    return this.define("marker", `${all.join(" ")} overflow="visible"`, inside);
  }

  /** A copy of a symbol. What its shapes don't say themselves they take from the copy. */
  private use(element: Element, style: CSSStyleDeclaration, matrix: Matrix): string {
    const found = this.find(
      idIn(element.getAttribute("href") ?? element.getAttribute("xlink:href")) ?? "",
    );
    if (!found) return "";
    const number = (name: string) => Number.parseFloat(element.getAttribute(name) ?? "") || 0;
    const above = getComputedStyle(found);
    const taken = (child: Element) => {
      const own = getComputedStyle(child);
      return new Proxy(own, {
        get(_, name) {
          const key = name as keyof CSSStyleDeclaration;
          const value = own[key];
          if (typeof value !== "string") return value;
          if (value === above[key]) return style[key];
          return value === above.color ? style.color : value;
        },
      });
    };
    const inside = (parent: Element, at: Matrix, width: number, height: number): string => {
      let to = at;
      let [w, h] = [width, height];
      const view = parent
        .getAttribute("viewBox")
        ?.trim()
        .split(/[\s,]+/)
        .map(Number);
      if (view) {
        const [x = 0, y = 0, across = 1, down = 1] = view;
        const fit = Math.min(width / across, height / down);
        to = multiply(at, {
          ...identity,
          a: fit,
          d: fit,
          e: (width - across * fit) / 2 - x * fit,
          f: (height - down * fit) / 2 - y * fit,
        });
        [w, h] = [across, down];
      }
      return [...parent.children]
        .map((child) => {
          const next = multiply(to, ownMatrix(child));
          return /^(g|svg)$/i.test(child.tagName)
            ? inside(child, next, w, h)
            : this.shape(child, taken(child), next);
        })
        .join("");
    };
    return inside(
      found,
      multiply(matrix, { ...identity, e: number("x"), f: number("y") }),
      number("width"),
      number("height"),
    );
  }

  private text(
    element: SVGTextElement,
    style: CSSStyleDeclaration,
    matrix: Matrix,
    own: Rect,
    place: Place,
  ): string {
    const words = element.textContent?.trim();
    if (!words) return "";
    const { x, y } = element.getStartPositionOfChar(0);
    const markup = `<text transform="${matrixText(matrix)}" x="${short(x)}" y="${short(y)}"${this.font(style)}${inkAttributes("fill", style.fill, Number(style.fillOpacity || 1))} textLength="${short(element.getComputedTextLength())}" lengthAdjust="spacingAndGlyphs">${xml(words)}</text>`;
    return this.add(markup, own, place);
  }
}

type ShapeStyle = Pick<
  CSSStyleDeclaration,
  | "fill"
  | "fillOpacity"
  | "fillRule"
  | "stroke"
  | "strokeWidth"
  | "strokeOpacity"
  | "strokeDasharray"
  | "strokeDashoffset"
  | "strokeLinecap"
  | "strokeLinejoin"
  | "vectorEffect"
  | "paintOrder"
  | "markerStart"
  | "markerMid"
  | "markerEnd"
>;

/** What a list of transforms comes to. */
const consolidated = (list: SVGAnimatedTransformList | undefined): Matrix =>
  list?.baseVal?.consolidate()?.matrix ?? identity;
const ownMatrix = (element: Element) => consolidated((element as SVGGraphicsElement).transform);

/** What lies above its neighbours by a `z-index`. */
function levelOf(node: Node): number {
  if (node.nodeType !== 1) return 0;
  const { position, zIndex } = getComputedStyle(node as Element);
  return position === "static" ? 0 : Number.parseInt(zIndex, 10) || 0;
}

function cornersOf(style: CSSStyleDeclaration, { width, height }: Rect): Corners {
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((radius) => {
    const [across, down = across] = splitValue(radius ?? "", " ");
    return [lengthOf(across, width), lengthOf(down, height)] as const;
  });
}

function dashes(line: string | undefined, width: number): string {
  if (line === "dashed") return ` stroke-dasharray="${short(width * 3)} ${short(width * 3)}"`;
  if (line === "dotted") return ` stroke-dasharray="0 ${short(width * 2)}" stroke-linecap="round"`;
  return "";
}

const splitDeclarations = (text: string | null): [string, string][] =>
  (text ?? "").split(";").flatMap((part) => {
    const at = part.indexOf(":");
    return at < 0 ? [] : [[part.slice(0, at).trim(), part.slice(at + 1).trim()]];
  });

/** How an element is turned, leant, stretched or mirrored, or null when it is only moved: that is in its places. */
function turnOf(style: CSSStyleDeclaration): Matrix | null {
  const has = (value: string | undefined) =>
    value !== undefined && value !== "" && value !== "none";
  if (!has(style.transform) && !has(style.rotate) && !has(style.scale)) return null;
  const [across = 1, down = across] = has(style.scale) ? style.scale.split(" ").map(Number) : [];
  const angle = has(style.rotate) ? (Number.parseFloat(style.rotate) * Math.PI) / 180 : 0;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const outer: Matrix = {
    a: cos * across,
    b: sin * across,
    c: -sin * down,
    d: cos * down,
    e: 0,
    f: 0,
  };
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = has(style.transform)
    ? (/^matrix\((.*)\)$/.exec(style.transform)?.[1]?.split(",").map(Number) ?? [])
    : [];
  const whole = multiply(outer, { a, b, c, d, e, f });
  const near = (one: number, other: number) => Math.abs(one - other) < 1e-4;
  return near(whole.a, 1) && near(whole.b, 0) && near(whole.c, 0) && near(whole.d, 1)
    ? null
    : whole;
}

/** The words of the elements that an attribute names. */
const wordsOf = (element: Element, attribute: string) =>
  (element.getAttribute(attribute) ?? "")
    .split(/\s+/)
    .flatMap((id) => (id && element.ownerDocument.getElementById(id)?.textContent?.trim()) || [])
    .join(" ");

/** What a chart is called, on the page and to screen readers. */
export const chartName = (chart: Element): string =>
  wordsOf(chart, "aria-labelledby") || chart.getAttribute("aria-label")?.trim() || "";

/**
 * Takes what isn't for the picture out of the chart's layout, so that no gap is left where a button stood, and answers
 * with what puts it back. The room goes below the chart meanwhile, or a page that is scrolled to its end would jump.
 */
function putAway(chart: Element, unwanted: (element: Element) => boolean): () => void {
  const gone = [...chart.querySelectorAll<HTMLElement>("*")].filter((element) => {
    // What lies over the chart leaves no gap, and the slider among it may have the focus.
    if (!unwanted(element) || !("style" in element)) return false;
    // What stands in a row keeps its room, or the words beside it would leave their column.
    if (chart.contains(element.closest('tr,[role="row"]'))) return false;
    return !/^(absolute|fixed|sticky)$/.test(getComputedStyle(element).position);
  });
  const { height } = chart.getBoundingClientRect();
  const changed = [chart as HTMLElement, ...gone].map(
    (element) => [element, element.getAttribute("style")] as const,
  );
  for (const element of gone) element.style.setProperty("display", "none", "important");
  const less = height - chart.getBoundingClientRect().height;
  if (less > 0) {
    const margin = Number.parseFloat(getComputedStyle(chart).marginBottom) || 0;
    (chart as HTMLElement).style.setProperty("margin-bottom", `${margin + less}px`, "important");
  }
  return () => {
    for (const [element, style] of changed) {
      if (style === null) element.removeAttribute("style");
      else element.setAttribute("style", style);
    }
  };
}

let files = 0;

/**
 * A chart as it stands on the page, as the text of an SVG file: real lines, boxes and texts, with every colour worked
 * out, no classes and nothing it would have to load. It is the whole chart, also what one would have to scroll to, in
 * the range that shows, without its controls and what only shows under a pointer. It throws when the chart isn't on
 * the page or has no size.
 */
export function chartToSvg(
  chart: Element,
  {
    background = "card",
    include = ["title", "legend"],
    source,
    title,
    scale = 1,
  }: ChartToSvgOptions = {},
): string {
  const page = chart.ownerDocument;
  const own = chart.getBoundingClientRect();
  if (!chart.isConnected || !(own.width > 0)) {
    throw new Error("Glowyx UI: the chart can't be exported, because it isn't shown on the page.");
  }
  const { fontFamily } = getComputedStyle(chart);
  const prefix = `chart${++files}`;

  // The chart's own heading may be shown above it already. Then it is a part of the drawing, or left out of it.
  const caption = [...chart.children].find(
    (child) => child.tagName === "FIGCAPTION" && child.getBoundingClientRect().height > 1,
  );
  const captioned = caption !== undefined && title === undefined && include.includes("title");
  const name = title ?? (chartName(chart) || "Chart");
  const description = wordsOf(chart, "aria-describedby");
  const bring = putAway(chart, (element) =>
    element === caption ? !captioned : stays(element, include.includes("legend")),
  );
  const pen = new Drawing(chart, fontFamily, include.includes("legend"), prefix);
  let drawn: string;
  try {
    drawn = pen.draw(chart);
  } finally {
    bring();
  }
  if (!drawn) {
    throw new Error("Glowyx UI: the chart can't be exported, because nothing of it is drawn yet.");
  }
  let [left, right] = [Math.floor(pen.left), Math.ceil(pen.right)];
  const top = Math.floor(pen.top);
  const height = Math.ceil(pen.bottom) - top;

  // The browser breaks these lines too, so any language comes out right. They are gone again before anything is painted.
  const beside = chart.parentElement ?? page.body;
  const write = (text: string, css: string, width = `${right - left}px`) => {
    const element = page.createElement("div");
    element.textContent = text;
    element.style.cssText = `all:initial;position:fixed;left:0;top:0;box-sizing:border-box;width:${width};overflow-wrap:anywhere;direction:${getComputedStyle(chart).direction || "ltr"};${css}`;
    element.style.fontFamily = fontFamily;
    beside.append(element);
    try {
      const markup = new Drawing(element, fontFamily, true, prefix).draw(element);
      const box = element.getBoundingClientRect();
      return {
        markup,
        width: box.width,
        height: Math.ceil(box.height),
        x: -box.left,
        y: -box.top,
        background: getComputedStyle(element).backgroundColor,
      };
    } finally {
      element.remove();
    }
  };
  // Its own name isn't written twice, where a part of the drawing has it.
  const named =
    (chart.tagName === "FIGURE" || chart.hasAttribute("aria-label")) &&
    !drawn.includes(`>${xml(name)}</text>`);
  const headed = include.includes("title") && !captioned && (title || named) ? name : "";
  const [large, small] = [
    "font-size:16px;line-height:24px;font-weight:600;color:var(--foreground,CanvasText)",
    "font-size:12px;line-height:16px;color:var(--muted-foreground,CanvasText)",
  ];
  // A small drawing in a wide chart is no measure for the words: those that need more get all of the chart's width.
  const room = right - left;
  if (
    [write(headed, large, "max-content"), write(source ?? "", small, "max-content")].some(
      (words) => words.width > room,
    )
  ) {
    left = Math.min(left, Math.floor(own.left));
    right = Math.max(right, Math.ceil(own.right));
  }
  const width = right - left;
  const heading = headed ? write(headed, large) : null;
  const foot = source ? write(source, small) : null;
  const ground =
    background === "card" ? write("", "background-color:var(--card,Canvas)").background : null;

  const above = heading ? heading.height + GAP : 0;
  const whole = {
    width: width + 2 * PADDING,
    height: above + height + (foot ? foot.height + GAP : 0) + 2 * PADDING,
  };
  const moved = (markup: string, x: number, y: number) =>
    `<g transform="translate(${short(x)} ${short(y)})">${markup}</g>`;
  return [
    `<svg xmlns="${SVG}" width="${short(whole.width * scale)}" height="${short(whole.height * scale)}" viewBox="0 0 ${whole.width} ${whole.height}" direction="ltr" role="img" aria-labelledby="${prefix}-title${description ? ` ${prefix}-desc` : ""}" font-family="${xml(fontFamily)}">`,
    `<title id="${prefix}-title">${xml(name)}</title>`,
    description ? `<desc id="${prefix}-desc">${xml(description)}</desc>` : "",
    `<defs>${pen.definitions}</defs>`,
    ground
      ? `<rect width="${whole.width}" height="${whole.height}"${inkAttributes("fill", ground)}/>`
      : "",
    heading ? moved(heading.markup, PADDING + heading.x, PADDING + heading.y) : "",
    moved(drawn, PADDING - left, PADDING + above - top),
    foot ? moved(foot.markup, PADDING + foot.x, PADDING + above + height + GAP + foot.y) : "",
    "</svg>",
  ].join("\n");
}
