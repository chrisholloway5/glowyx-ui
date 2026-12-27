/**
 * Runs inside the page: says what is drawn there, as plain data that Node makes layers from. Built by
 * scripts/figma/open.ts and put on `window.figmaRead`.
 */
import { cutOf } from "../clips.ts";
import type { Picture } from "../draft.ts";
import { MAPPED, PROPS } from "./props.ts";

export type Rect = readonly [x: number, y: number, width: number, height: number];

/** How a box is turned, and how large it would be if it weren't. */
export interface Turned {
  matrix: readonly [number, number, number, number];
  size: readonly [width: number, height: number];
}

/** An element that takes part in the layout. */
export interface RawBox {
  is: "box";
  key: string;
  tag: string;
  slot?: string;
  /** What names an icon: "lucide-search". */
  classes?: string;
  role?: string;
  box: Rect;
  /** Set when it is turned, flipped or stretched to one side. */
  turned?: Turned;
  /** An element in a line of text that takes several lines: its part on each. */
  pieces?: Rect[];
  /** The words of a text field, which are in no text node. */
  field?: {
    text: string;
    placeholder: boolean;
    width: number;
    /** How high a line is that nobody sets: a field of one line has no other. */
    height: number;
    /** How many lines the words take in a field of several. */
    lines?: number;
  };
  /** The address of an image. */
  image?: string;
  /** How large the image is by itself. */
  natural?: readonly [number, number];
  /** Whether the browser couldn't show the image, and drew a mark of its own and the words for it instead. */
  missing?: true;
  /** What of it the browser draws in a way that nothing here says. */
  odd?: string[];
  kids: RawKid[];
}

/** Text that stands directly in an element, with a box for each line it takes. */
export interface RawText {
  is: "text";
  /** Of the element it stands in, whose style it has. */
  key: string;
  text: string;
  lines: Rect[];
  /** What stands on each line, when there are several. */
  broken?: string[];
  /** How wide a space is that the page shows before the words, and after them. */
  lead?: number;
  tail?: number;
  /** The element whose line under or through the words it is, when that is another. */
  lined?: string;
}

/** A shape of an SVG, in the units of the page. */
export interface RawShape {
  is: "shape";
  key: string;
  data: string;
  /** Set when a shape in it is a hole, whatever the sheet says of its fill. */
  rule?: "EVENODD";
  /** The dashes of its line and where they begin, in its own units. */
  dashes?: { pattern: number[]; offset: number };
  matrix: readonly [number, number, number, number, number, number];
  /** Every element around it up to the svg, whose opacity counts too. */
  within: string[];
  /** What each clip path around it leaves of the page. */
  clips?: RawCut[];
  /** What a mask lets through of it, or that it can't be read. */
  mask?: RawMask | "strange";
}

type RawMatrix = RawShape["matrix"];

/** What a clip path leaves: a rectangle or some shapes, in the units of the page, or what can't be read. */
export type RawCut = Rect | RawCutters | "strange";

export interface RawCutters {
  shapes: { data: string; matrix: RawMatrix; rule: "NONZERO" | "EVENODD" }[];
}

/** A drawing that hides what lies over it where it is dark. */
export interface RawMask {
  key: string;
  kids: RawKid[];
}

/** Text of an SVG. */
export interface RawLabel {
  is: "label";
  key: string;
  text: string;
  box: Rect;
  scale: number;
  turned?: true;
  within: string[];
  clips?: RawCut[];
  mask?: RawMask | "strange";
}

/** What stands in an SVG and is no shape, no text and no group: a picture, for one. */
export interface RawOther {
  is: "other";
  tag: string;
}

export type RawKid = RawBox | RawText | RawShape | RawLabel | RawOther;

/** For each key what `PROPS` and `MAPPED` come to, in their order. */
export type Styles = Record<string, string[]>;

export interface RawGradient {
  kind: "linear" | "radial";
  units: string;
  /** x1 y1 x2 y2, or cx cy r. */
  at: readonly number[];
  matrix: readonly [number, number, number, number, number, number];
  stops: { at: number; key: string }[];
}

let keys = new WeakMap<Element, string>();
let known: Element[] = [];
/** How much larger or smaller than its sheet says an element is shown, by key, where it isn't as large. */
let scaled: Record<string, number> = {};

const keyOf = (element: Element): string => {
  const has = keys.get(element);
  if (has) return has;
  const key = String(known.length);
  known.push(element);
  keys.set(element, key);
  return key;
};

const rectOf = ({ x, y, width, height }: DOMRect): Rect => [x, y, width, height];

/** Elements and pseudo-elements that can't be seen, for they have no opacity. */
let faint: (readonly [element: Element, pseudo: string])[] = [];
/** Those of them that are seen by night, such as a glow. */
let nightly = new WeakMap<Element, string[]>();

/** Notes by day what has no opacity. */
export function noteFaint(selector: string): void {
  nightly = new WeakMap();
  faint = Array.from(document.querySelectorAll(`${selector}, ${selector} *`)).flatMap((element) =>
    ["", "::before", "::after"]
      .filter((pseudo) => Number(getComputedStyle(element, pseudo || null).opacity) === 0)
      .map((pseudo) => [element, pseudo] as const),
  );
}

/** Notes by night what of that has some. */
export function noteNightly(): void {
  for (const [element, pseudo] of faint)
    if (Number(getComputedStyle(element, pseudo || null).opacity) > 0)
      nightly.set(element, [...(nightly.get(element) ?? []), pseudo]);
}

/** Whether something is never seen, by day or by night. */
const isFaint = (element: Element, { opacity }: CSSStyleDeclaration, pseudo = "") =>
  Number(opacity) === 0 && !nightly.get(element)?.includes(pseudo);

/** Whether anything of an element can be seen, itself or in it. */
function isGone(element: Element, style: CSSStyleDeclaration): boolean {
  if (style.display === "none") return true;
  // Hidden from sight for screen readers: a pixel, cut off.
  const { width, height } = element.getBoundingClientRect();
  if (style.position === "absolute" || style.position === "fixed") {
    if (width <= 1.5 && height <= 1.5 && style.overflow !== "visible") return true;
    if (style.clipPath === "inset(50%)" || style.clip === "rect(0px, 0px, 0px, 0px)") return true;
  }
  return isFaint(element, style);
}

/** What an element does to itself, as a matrix: turning and stretching, however the sheet says it. */
function matrixOf({ display, rotate, scale, transform, zoom }: CSSStyleDeclaration): DOMMatrix {
  const matrix = new DOMMatrix();
  matrix.scaleSelf(Number(zoom) || 1);
  if (display === "inline") return matrix;
  const turn = /^(-?[\d.]+)deg$/.exec(rotate)?.[1];
  if (turn) matrix.rotateSelf(Number(turn));
  // Around another axis than the one that points at us.
  else if (rotate !== "none" && rotate !== "") matrix.skewXSelf(45);
  if (scale !== "none" && scale !== "") {
    const [x = 1, y = x] = scale.split(" ").map(Number);
    matrix.scaleSelf(x, y);
  }
  return transform === "none" ? matrix : matrix.multiply(new DOMMatrix(transform));
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.001;

/** How an element is turned in the page, by itself and with what is around it. One that isn't is left out. */
function turnedOf(
  element: HTMLElement,
  matrix: Turned["matrix"],
  scale: number,
): Turned | undefined {
  const [a, b, c, d] = matrix;
  if (near(a, 1) && near(b, 0) && near(c, 0) && near(d, 1)) return undefined;
  const { clipPath, maskImage } = getComputedStyle(element);
  const isQuarter = matrix.every((each) => near(Math.abs(each), 1) || near(each, 0));
  // Its place says all where nothing in it has a direction: no words, and nothing that is cut off.
  const isEven = !element.textContent?.trim() && clipPath === "none" && maskImage === "none";
  if (isQuarter && isEven) return undefined;
  // The page rounds the size of an element to whole pixels, but not that of the plain box around it.
  const { width, height } = element.getBoundingClientRect();
  const [A, B, C, D] = [a, b, c, d].map(Math.abs) as [number, number, number, number];
  const share = A * D - B * C;
  const size =
    Math.abs(share) > 0.3
      ? ([(D * width - C * height) / share, (A * height - B * width) / share] as const)
      : ([element.offsetWidth * scale, element.offsetHeight * scale] as const);
  return { matrix, size };
}

const number = (value: string) => Number.parseFloat(value) || 0;

/** The path of a basic shape. */
function pathOf(shape: SVGGeometryElement): string {
  const style = getComputedStyle(shape);
  const n = (name: string) => number(style.getPropertyValue(name));
  const attr = (name: string) => number(shape.getAttribute(name) ?? "");
  switch (shape.tagName) {
    case "path":
      return shape.getAttribute("d") ?? "";
    case "line":
      return `M${attr("x1")} ${attr("y1")}L${attr("x2")} ${attr("y2")}`;
    case "polyline":
    case "polygon": {
      const points = Array.from((shape as SVGPolygonElement).points, ({ x, y }) => `${x} ${y}`);
      if (points.length === 0) return "";
      return `M${points.join("L")}${shape.tagName === "polygon" ? "Z" : ""}`;
    }
    case "circle":
    case "ellipse": {
      const [cx, cy] = [n("cx"), n("cy")];
      const rx = shape.tagName === "circle" ? n("r") : n("rx");
      const ry = shape.tagName === "circle" ? n("r") : n("ry") || n("rx");
      if (rx <= 0 || ry <= 0) return "";
      // Its line begins at the right, which shows where it has dashes.
      return `M${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}Z`;
    }
    case "rect": {
      const [x, y, w, h] = [n("x"), n("y"), n("width"), n("height")];
      if (w <= 0 || h <= 0) return "";
      const given = [style.rx, style.ry].map((r) =>
        r === "auto" || r === "" ? undefined : number(r),
      );
      const rx = Math.min(given[0] ?? given[1] ?? 0, w / 2);
      const ry = Math.min(given[1] ?? given[0] ?? 0, h / 2);
      if (rx <= 0 || ry <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
      const corner = `A${rx} ${ry} 0 0 1`;
      return `M${x + rx} ${y}H${x + w - rx}${corner} ${x + w} ${y + ry}V${y + h - ry}${corner} ${x + w - rx} ${y + h}H${x + rx}${corner} ${x} ${y + h - ry}V${y + ry}${corner} ${x + rx} ${y}Z`;
    }
    default:
      return "";
  }
}

/** A plain rectangle that the sheet cuts to a shape is that shape, from the rectangle's corner. */
function cutRect(shape: SVGGeometryElement) {
  const { clipPath, x, y, width, height } = getComputedStyle(shape);
  if (!(shape instanceof SVGRectElement) || !/^(polygon|inset)/.test(clipPath)) return undefined;
  const cut = cutOf(clipPath, [0, 0, number(width), number(height)]);
  return typeof cut === "object" ? { ...cut, x: number(x), y: number(y) } : undefined;
}

/** The element that a property names: `url("#a")`. */
const named = (value: string): Element | null => {
  const id = /^url\("?#([^")]+)"?\)$/.exec(value)?.[1];
  return id === undefined ? null : document.getElementById(id);
};
const partsOf = ({ a, b, c, d, e, f }: DOMMatrix): RawMatrix => [a, b, c, d, e, f];
/** From the units of an element of a drawing to those of the page. */
const onPage = (element: Element | null): DOMMatrix | undefined => {
  const matrix = (element as SVGGraphicsElement | null)?.getScreenCTM();
  return matrix ? DOMMatrix.fromMatrix(matrix) : undefined;
};

/** What a clip path leaves of the page around an element of a drawing. */
function clipOf(element: Element): RawCut | undefined {
  const { clipPath } = getComputedStyle(element);
  const path = named(clipPath);
  if (!path) return cutOf(clipPath, [0, 0, 1, 1]) === "whole" ? undefined : "strange";
  const matrix = onPage(element);
  if (!matrix) return undefined;
  const parts = [...path.children].filter(({ tagName }) => !silent.test(tagName));
  const shapes = parts.filter((part) => part instanceof SVGGeometryElement);
  const isBox = path.getAttribute("clipPathUnits") === "objectBoundingBox";
  if (isBox || shapes.length < parts.length || shapes.length === 0) return "strange";
  const [only] = shapes;
  const data = shapes.map(pathOf);
  if (shapes.length === 1 && only instanceof SVGRectElement && !/A/.test(data[0] ?? "")) {
    const { x, y, width, height } = only;
    const from = new DOMPoint(x.baseVal.value, y.baseVal.value).matrixTransform(matrix);
    return [from.x, from.y, width.baseVal.value * matrix.a, height.baseVal.value * matrix.d];
  }
  return {
    shapes: shapes.map((shape, at) => {
      const own = shape.transform.baseVal.consolidate()?.matrix;
      const isHole = getComputedStyle(shape).clipRule === "evenodd";
      return {
        data: data[at] ?? "",
        matrix: partsOf(own ? matrix.multiply(own) : matrix),
        rule: isHole ? "EVENODD" : "NONZERO",
      };
    }),
  };
}

/** What a mask that is a drawing lets through of an element. It is drawn in the element's own units. */
function maskOf(element: Element): RawShape["mask"] {
  const { maskImage } = getComputedStyle(element);
  const mask = named(maskImage);
  if (!mask) return maskImage === "none" || maskImage === "" ? undefined : "strange";
  const [own, there] = [onPage(element), onPage(mask.closest("svg"))];
  if (!own || !there) return undefined;
  const kids: RawKid[] = [];
  drawings(mask, { within: [] }, kids);
  const onto = own.multiply(there.inverse());
  return {
    key: keyOf(element),
    kids: kids.map((kid) =>
      kid.is === "shape"
        ? { ...kid, matrix: partsOf(onto.multiply(new DOMMatrix([...kid.matrix]))) }
        : kid,
    ),
  };
}

/** The dashes of a line. A page may say how long it takes the line to be, and count them in that. */
function dashesOf(shape: SVGGeometryElement, style: CSSStyleDeclaration): RawShape["dashes"] {
  if (style.strokeDasharray === "none" || style.strokeDasharray === "") return undefined;
  const said = shape.pathLength.baseVal;
  const scale = said > 0 ? shape.getTotalLength() / said : 1;
  const pattern = style.strokeDasharray.split(/[\s,]+/).map((dash) => number(dash) * scale);
  if (pattern.every((dash) => dash === 0)) return undefined;
  return {
    pattern: pattern.length % 2 === 1 ? [...pattern, ...pattern] : pattern,
    offset: number(style.strokeDashoffset) * scale,
  };
}

/** What draws nothing by itself. */
const silent =
  /^(defs|symbol|title|desc|style|metadata|linearGradient|radialGradient|clipPath|mask|pattern|marker|filter|animate|animateTransform|animateMotion|set|view)$/;

/** What the groups around a part of a drawing do to it. */
type Around = Pick<RawShape, "within" | "clips" | "mask">;

function drawings(parent: Element, around: Around, found: RawKid[]): void {
  const { within } = around;
  for (const element of parent.children) {
    const style = getComputedStyle(element);
    if (style.display === "none" || Number(style.opacity) === 0) continue;
    const key = keyOf(element);
    const shape = element instanceof SVGGeometryElement ? cutRect(element) : undefined;
    const cut = shape ? undefined : clipOf(element);
    const clips = cut ? [...(around.clips ?? []), cut] : around.clips;
    const mask = maskOf(element) ?? around.mask;
    const hidden = { ...(clips && { clips }), ...(mask && { mask }) };
    if (element instanceof SVGTextElement) {
      const text = element.textContent?.trim();
      const matrix = element.getScreenCTM();
      if (!text || !matrix || style.visibility === "hidden") continue;
      const straight = Math.abs(matrix.b) + Math.abs(matrix.c) < 0.001;
      found.push({
        is: "label",
        key,
        text,
        box: rectOf(element.getBoundingClientRect()),
        scale: Math.hypot(matrix.a, matrix.b),
        ...(!straight && { turned: true as const }),
        within,
        ...hidden,
      });
    } else if (element instanceof SVGGeometryElement) {
      const matrix = element.getScreenCTM();
      const data = shape?.data ?? pathOf(element);
      if (!matrix || !data || style.visibility === "hidden") continue;
      const { a, b, c, d, e, f } = matrix.translate(shape?.x ?? 0, shape?.y ?? 0);
      const dashes = dashesOf(element, style);
      found.push({
        is: "shape",
        key,
        data,
        ...(shape?.rule === "EVENODD" && { rule: shape.rule }),
        ...(dashes && { dashes }),
        matrix: [a, b, c, d, e, f],
        within,
        ...hidden,
      });
    } else if (element.tagName === "foreignObject") {
      for (const child of element.children) {
        const box = readBox(child, onPage(element) ?? new DOMMatrix());
        if (box) found.push(box);
      }
    } else if (element.tagName === "g" || element.tagName === "svg" || element.tagName === "a") {
      drawings(element, { within: [...within, key], ...hidden }, found);
    } else if (!silent.test(element.tagName)) found.push({ is: "other", tag: element.tagName });
  }
}

/** How wide some words are in the font of an element. */
function sizeOf(text: string, style: CSSStyleDeclaration): { width: number; height: number } {
  const probe = document.createElement("span");
  probe.textContent = text;
  Object.assign(probe.style, { position: "absolute", whiteSpace: "pre", visibility: "hidden" });
  for (const name of ["font", "letterSpacing", "textTransform", "fontVariantNumeric"] as const)
    probe.style[name] = style[name];
  probe.style.lineHeight = "normal";
  document.body.append(probe);
  const { width, height } = probe.getBoundingClientRect();
  probe.remove();
  return { width, height };
}

function fieldOf(element: Element, style: CSSStyleDeclaration): RawBox["field"] {
  let text = "";
  let placeholder = false;
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    const { type } = element;
    if (["checkbox", "radio", "range", "color", "file", "hidden"].includes(type)) return undefined;
    text = type === "password" ? "•".repeat(element.value.length) : element.value;
    placeholder = text === "";
    text ||= element.placeholder;
  } else if (element instanceof HTMLSelectElement) {
    text = element.selectedOptions[0]?.label ?? "";
  } else return undefined;
  if (text === "") return undefined;
  const broken = element instanceof HTMLTextAreaElement && linesOf(text, element, style);
  return { text, placeholder, ...sizeOf(text, style), ...broken };
}

/** How many lines some words take in a field of several, and the words where they break in a word. */
function linesOf(
  text: string,
  field: HTMLTextAreaElement,
  style: CSSStyleDeclaration,
): { lines: number; text?: string } {
  const probe = document.createElement("div");
  // A line that is still empty has its height too.
  probe.textContent = text.replace(/\n$/, "\n ");
  Object.assign(probe.style, { position: "absolute", visibility: "hidden" });
  for (const name of ["font", "letterSpacing", "textTransform", "wordBreak"] as const)
    probe.style[name] = style[name];
  Object.assign(probe.style, { whiteSpace: "pre-wrap", overflowWrap: "break-word" });
  probe.style.width = `${field.clientWidth - number(style.paddingLeft) - number(style.paddingRight)}px`;
  probe.style.lineHeight = "20px";
  document.body.append(probe);
  const lines = Math.max(1, Math.round(probe.getBoundingClientRect().height / 20));
  const broken =
    breaksWords(style) && brokenText(probe.firstChild as Text, document.createRange()).join("\n");
  probe.remove();
  return { lines, ...(broken && { text: broken }) };
}

/** Whether a line may end within any word. Figma has no word for it, so the text says where it does. */
const breaksWords = ({ wordBreak }: CSSStyleDeclaration) => wordBreak === "break-all";

/** Controls whose parts are the browser's own, unless a sheet takes them away. */
const drawn = ["checkbox", "radio", "range", "color", "file"];
/** Those that no sheet can take away: a date has its day, month and year in fields of its own. */
const dated = ["date", "datetime-local", "month", "time", "week"];

function isNative(element: Element, { appearance }: CSSStyleDeclaration): boolean {
  if (element instanceof HTMLProgressElement || element instanceof HTMLMeterElement)
    return appearance !== "none";
  if (element instanceof HTMLSelectElement) return element.multiple || element.size > 1;
  if (!(element instanceof HTMLInputElement)) return false;
  return dated.includes(element.type) || (drawn.includes(element.type) && appearance !== "none");
}

/** Whether the first letter of a text stands apart, so that the lines run round it. */
function hasInitial(element: Element): boolean {
  if (!Array.from(element.childNodes).some((child) => child instanceof Text)) return false;
  const style = getComputedStyle(element, "::first-letter");
  const lines = style.getPropertyValue("initial-letter");
  return style.float !== "none" || (lines !== "" && lines !== "normal");
}

/** Whether the letters are larger than their size says, which `text-fit` does without a word. */
const isFitted = (style: CSSStyleDeclaration): boolean =>
  !["", "none"].includes(style.getPropertyValue("text-fit"));

function oddOf(element: Element, style: CSSStyleDeclaration): string[] {
  return [
    ...(isNative(element, style) ? ["a control that the browser draws"] : []),
    ...(hasInitial(element) ? ["a first letter that the lines run round"] : []),
    ...(isFitted(style) ? ["words that the browser makes as wide as their box"] : []),
  ];
}

/** What a page shows as one space. One that no line breaks at isn't among them. */
const SPACES = /[ \t\n\r\f]+/g;

/** What stands on each line of a text that takes several. */
function brokenText(node: Text, range: Range): string[] {
  const lines: string[] = [];
  let top = Number.NEGATIVE_INFINITY;
  for (let at = 0; at < node.length; at++) {
    range.setStart(node, at);
    range.setEnd(node, at + 1);
    const rect = range.getClientRects()[0];
    if (rect && rect.width > 0 && rect.top > top + rect.height / 2) {
      lines.push("");
      top = rect.top;
    }
    const last = lines.pop();
    if (last !== undefined) lines.push(last + node.data[at]);
  }
  return lines.map((line) => line.replace(SPACES, " ").trim());
}

/** How wide the spaces are that the page shows at one end of a text. */
function spaceOf(node: Text, range: Range, from: number, to: number): number {
  if (from >= to) return 0;
  range.setStart(node, from);
  range.setEnd(node, to);
  return Array.from(range.getClientRects()).reduce((sum, { width }) => sum + width, 0);
}

/** The element whose line is drawn under or through a text. It goes on into what is in it. */
function linedBy(parent: Element): Element | undefined {
  for (let at: Element | null = parent; at; at = at.parentElement) {
    const style = getComputedStyle(at);
    if (style.textDecorationLine !== "none") return at;
    const isApart = /^inline-/.test(style.display) || /absolute|fixed/.test(style.position);
    if (isApart || style.float !== "none") return undefined;
  }
  return undefined;
}

/** Whether it is a space between words that the page doesn't show, for a line ends there. */
function isBreak(node: Text): boolean {
  const beside = [node.previousSibling, node.nextSibling].map((one) =>
    one instanceof Element ? getComputedStyle(one).display : one instanceof Text ? "inline" : "",
  );
  return (
    /^[ \t\n\r\f]+$/.test(node.data) &&
    beside.every((display) => display.startsWith("inline")) &&
    beside.includes("inline")
  );
}

/** Text as the page shows it, where several spaces are one. */
function textOf(node: Text, style: CSSStyleDeclaration): RawText | undefined {
  const range = document.createRange();
  range.selectNodeContents(node);
  const lines = Array.from(range.getClientRects(), rectOf).filter(([, , width]) => width > 0);
  if (lines.length === 0)
    return isBreak(node)
      ? { is: "text", key: keyOf(node.parentElement as Element), text: " ", lines }
      : undefined;
  const isPlain = !style.whiteSpace.startsWith("pre");
  const broken = lines.length > 1 && brokenText(node, range);
  const whole = isPlain ? node.data.replace(SPACES, " ") : node.data;
  const text = broken && breaksWords(style) ? broken.join("\n") : whole;
  const parent = node.parentElement as Element;
  const lead = isPlain && spaceOf(node, range, 0, node.data.search(/\S|$/));
  const tail = isPlain && spaceOf(node, range, node.data.trimEnd().length, node.length);
  const lined = linedBy(parent);
  return {
    is: "text",
    key: keyOf(parent),
    text,
    lines,
    ...(broken && { broken }),
    ...(lead && { lead }),
    ...(tail && { tail }),
    ...(lined && lined !== parent && { lined: keyOf(lined) }),
  };
}

/** What is drawn of an element, in one that is shown so much larger than its sheet says, or turned so. */
function readBox(element: Element, around: DOMMatrix): RawBox | undefined {
  const style = getComputedStyle(element);
  if (isGone(element, style)) return undefined;
  const key = keyOf(element);
  const isHtml = element instanceof HTMLElement;
  const matrix = isHtml ? around.multiply(matrixOf(style)) : around;
  const { a, b, c, d } = matrix;
  const scale = Math.sqrt(Math.abs(a * d - b * c)) || 1;
  if (isHtml && !near(scale, 1)) scaled[key] = scale;
  const turned = isHtml
    ? turnedOf(element, [a / scale, b / scale, c / scale, d / scale], scale)
    : undefined;
  const field = fieldOf(element, style);
  const kids: RawKid[] = [];
  if (element instanceof SVGSVGElement) drawings(element, { within: [] }, kids);
  else if (!field) {
    for (const child of element.childNodes) {
      if (child instanceof Text) {
        const text = style.visibility === "hidden" ? undefined : textOf(child, style);
        if (text) kids.push(text);
      } else if (child instanceof HTMLBRElement) {
        kids.push({ is: "text", key: keyOf(element), text: "\n", lines: [] });
      } else if (child instanceof Element) {
        const box = readBox(child, matrix);
        if (box) kids.push(box);
      }
    }
  }
  const slot = element.getAttribute("data-slot");
  const role = element.getAttribute("role");
  const classes = element instanceof SVGElement ? element.getAttribute("class") : null;
  const odd = oddOf(element, style);
  const pieces =
    style.display === "inline"
      ? Array.from(element.getClientRects(), rectOf).filter(([, , width]) => width > 0)
      : [];
  return {
    is: "box",
    key,
    tag: element.tagName.toLowerCase(),
    ...(slot && { slot }),
    ...(role && { role }),
    ...(classes && { classes }),
    box: rectOf(element.getBoundingClientRect()),
    ...(pieces.length > 1 && { pieces }),
    ...(turned && { turned }),
    ...(field && { field }),
    ...(odd.length > 0 && { odd }),
    ...(element instanceof HTMLImageElement && {
      image: sourceOf(element),
      natural: [element.naturalWidth, element.naturalHeight] as const,
      ...(missing.has(element) && { missing: true as const }),
    }),
    kids,
  };
}

/**
 * Puts what each `<use>` shows in its place. A copy has the style that it takes from where it stands, and
 * the browser keeps its own out of reach.
 */
export function unfold(): void {
  for (const use of document.querySelectorAll<SVGUseElement>("svg use")) {
    const shown = document.getElementById(use.href.baseVal.replace(/^#/, ""));
    if (!shown || shown.contains(use)) continue;
    const isSymbol = shown instanceof SVGSymbolElement;
    const copy = shown.cloneNode(true) as Element;
    const inside = isSymbol ? document.createElementNS(shown.namespaceURI, "svg") : copy;
    inside.removeAttribute("id");
    const [x, y, width, height] = (["x", "y", "width", "height"] as const).map(
      (name) => use[name].baseVal.value,
    );
    if (isSymbol) {
      for (const name of ["viewBox", "preserveAspectRatio"]) {
        const value = shown.getAttribute(name);
        if (value !== null) inside.setAttribute(name, value);
      }
      inside.setAttribute("overflow", "visible");
      if (width) inside.setAttribute("width", String(width));
      if (height) inside.setAttribute("height", String(height));
      inside.append(...copy.childNodes);
    }
    const group = document.createElementNS(use.namespaceURI, "g");
    for (const { name, value } of use.attributes)
      if (!/^(xlink:)?href$|^(x|y|width|height)$/.test(name)) group.setAttribute(name, value);
    const own = use.getAttribute("transform") ?? "";
    group.setAttribute("transform", `${own} translate(${x} ${y})`.trim());
    group.append(inside);
    use.replaceWith(group);
  }
}

const sourceOf = (image: HTMLImageElement) => image.currentSrc || image.src;

/** The images that can't be shown. */
let missing = new WeakSet<Element>();

const canShow = async (source: string): Promise<boolean> => {
  const image = new Image();
  image.src = source;
  return image.decode().then(
    () => true,
    () => false,
  );
};

/** Notes which images can't be shown. The example of a mail whose pictures are blocked has one. */
export async function noteMissing(selector: string): Promise<void> {
  const images = Array.from(document.querySelectorAll(selector), (element) => [
    ...(element instanceof HTMLImageElement ? [element] : []),
    ...element.querySelectorAll("img"),
  ]).flat();
  const shown = new Map<string, boolean>();
  for (const image of images) {
    const source = sourceOf(image);
    if (!shown.has(source)) shown.set(source, await canShow(source));
    if (!shown.get(source)) missing.add(image);
  }
}

/** Forgets the elements of an earlier page. */
export function forget(): void {
  keys = new WeakMap();
  missing = new WeakSet();
  known = [];
  scaled = {};
}

export const scales = (): Record<string, number> => scaled;

/** What is drawn in the first element that a selector finds, or in every one. */
export const read = (selector: string): (RawBox | null)[] =>
  Array.from(
    document.querySelectorAll(selector),
    (element) => readBox(element, new DOMMatrix()) ?? null,
  );

/** The elements with a `::before`, an `::after` or a list's mark, by key, marked so that Node finds them. */
export function pseudos(): string[] {
  return known.flatMap((element, at) => {
    const found = (["before", "after"] as const).filter((which) => {
      const style = getComputedStyle(element, `::${which}`);
      if (style.content === "none" || style.content === "normal") return false;
      const isHidden = style.display === "none" || style.visibility === "hidden";
      return !isHidden && !isFaint(element, style, `::${which}`);
    });
    const { display, listStyleType } = getComputedStyle(element);
    const all = [
      ...found,
      ...(display === "list-item" && listStyleType !== "none" ? ["marker"] : []),
    ];
    if (all.length === 0 || !element.isConnected) return [];
    element.setAttribute("data-figma", String(at));
    return all.map((which) => `${at}::${which}`);
  });
}

function valuesOf(element: Element, pseudo?: string): string[] {
  const style = getComputedStyle(element, pseudo);
  // What a sheet says, before the page works it out: "auto", "100%".
  const said = pseudo ? undefined : element.computedStyleMap?.();
  return [
    ...PROPS.map((name) => style.getPropertyValue(name)),
    ...MAPPED.map((name) => said?.get(name)?.toString() ?? ""),
  ];
}

/** The style of every element that was read, and of these pseudo-elements. */
function all(pseudo: readonly string[]): Styles {
  const found: Styles = {};
  known.forEach((element, at) => {
    if (element.isConnected) found[at] = valuesOf(element);
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)
      found[`${at}::placeholder`] = valuesOf(element, "::placeholder");
  });
  for (const key of pseudo) {
    const [at = "", which] = key.split("::");
    const element = known[Number(at)];
    if (element?.isConnected) found[key] = valuesOf(element, `::${which}`);
  }
  return found;
}

let plain: Styles = {};
export function styles(pseudo: readonly string[] = []): Styles {
  plain = all(pseudo);
  return plain;
}

/** For each element whose style isn't what `styles` found: the places in the list, and what is there now. */
export type Changes = Readonly<Record<string, readonly (readonly [at: number, value: string])[]>>;

/** What is other now. All of it would be megabytes, and most of it the same. */
export function changes(pseudo: readonly string[] = []): Changes {
  return Object.fromEntries(
    Object.entries(all(pseudo)).flatMap(([key, values]) => {
      const before = plain[key];
      const other = values.flatMap((value, at) =>
        value === before?.[at] ? [] : [[at, value] as const],
      );
      return other.length > 0 ? [[key, other] as const] : [];
    }),
  );
}

/** Every gradient of the page by its id. Their stops become known elements, with a style. */
export function gradients(): Record<string, RawGradient> {
  const found: Record<string, RawGradient> = {};
  for (const element of document.querySelectorAll<SVGGradientElement>(
    "linearGradient[id], radialGradient[id]",
  )) {
    const of = (name: string, percent: string) => {
      const value = element.getAttribute(name) ?? percent;
      return value.endsWith("%") ? number(value) / 100 : number(value);
    };
    const linear = element.tagName === "linearGradient";
    const { a, b, c, d, e, f } = element.gradientTransform.baseVal.consolidate()?.matrix ?? {
      a: 1,
      b: 0,
      c: 0,
      d: 1,
      e: 0,
      f: 0,
    };
    found[element.id] = {
      kind: linear ? "linear" : "radial",
      units: element.getAttribute("gradientUnits") ?? "objectBoundingBox",
      at: linear
        ? [of("x1", "0%"), of("y1", "0%"), of("x2", "100%"), of("y2", "0%")]
        : [of("cx", "50%"), of("cy", "50%"), of("r", "50%")],
      matrix: [a, b, c, d, e, f],
      stops: Array.from(element.querySelectorAll("stop"), (stop) => ({
        at: stop.offset.baseVal,
        key: keyOf(stop),
      })),
    };
  }
  return found;
}

/** Sets variables on the page's root, or takes them away again. */
export function dye(values: Readonly<Record<string, string>> | null): void {
  const { style } = document.documentElement;
  if (values) for (const [name, value] of Object.entries(values)) style.setProperty(name, value);
  else {
    for (const name of Array.from(style)) if (name.startsWith("--")) style.removeProperty(name);
  }
}

/** What each expression comes to as the value of a property: "color" of "var(--primary)". */
export function resolve(asked: readonly (readonly [property: string, value: string])[]): string[] {
  const probe = document.createElement("div");
  document.body.append(probe);
  const found = asked.map(([property, value]) => {
    probe.style.cssText = "position:absolute;border-style:solid";
    probe.style.setProperty(property, value);
    return getComputedStyle(probe).getPropertyValue(property);
  });
  probe.remove();
  return found;
}

/** Reads an image as a PNG in base64, twice as large as it is shown, but a photograph no larger than it is. */
export async function picture({ source, width, height, filter }: Picture): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const isDrawn = /^data:image\/svg|\.svg(?:[?#]|$)/.test(source);
  const scale = Math.min(
    isDrawn ? 4 : 1,
    Math.max((2 * width) / image.naturalWidth, (2 * height) / image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round((image.naturalWidth || width) * scale));
  canvas.height = Math.max(1, Math.round((image.naturalHeight || height) * scale));
  const pen = canvas.getContext("2d");
  if (pen && filter !== "") pen.filter = filter;
  pen?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png").replace(/^data:image\/png;base64,/, "");
}

/** Nothing moves from now on, so a colour is there as soon as it is set. */
export function hold(): void {
  const style = document.createElement("style");
  style.textContent =
    "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";
  document.head.append(style);
}
