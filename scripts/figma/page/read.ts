/**
 * Runs inside the page: says what is drawn there, as plain data that Node makes layers from. Built by
 * scripts/figma/open.ts and put on `window.figmaRead`.
 */
import { MAPPED, PROPS } from "./props.ts";

export type Rect = readonly [x: number, y: number, width: number, height: number];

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
  /** Set when it is turned, flipped or stretched. */
  turned?: true;
  /** The words of a text field, which are in no text node. */
  field?: {
    text: string;
    placeholder: boolean;
    width: number;
    /** How high a line is that nobody sets: a field of one line has no other. */
    height: number;
  };
  /** The address of an image. */
  image?: string;
  /** Set for a control that the browser draws by itself, whatever the sheet says of its box. */
  native?: true;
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
}

/** A shape of an SVG, in the units of the page. */
export interface RawShape {
  is: "shape";
  key: string;
  data: string;
  matrix: readonly [number, number, number, number, number, number];
  /** Every element around it up to the svg, whose opacity counts too. */
  within: string[];
  clip?: Rect;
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
}

export type RawKid = RawBox | RawText | RawShape | RawLabel;

/** For each key what `PROPS` and `MAPPED` come to, in their order. */
export type Styles = Record<string, string[]>;

export interface RawGradient {
  kind: "linear" | "radial";
  units: string;
  /** x1 y1 x2 y2, or cx cy r. */
  at: number[];
  matrix: readonly [number, number, number, number, number, number];
  stops: { at: number; key: string }[];
}

let keys = new WeakMap<Element, string>();
let known: Element[] = [];

const keyOf = (element: Element): string => {
  const has = keys.get(element);
  if (has) return has;
  const key = String(known.length);
  known.push(element);
  keys.set(element, key);
  return key;
};

const rectOf = ({ x, y, width, height }: DOMRect): Rect => [x, y, width, height];

/** Whether anything of an element can be seen, itself or in it. */
function isGone(element: Element, style: CSSStyleDeclaration): boolean {
  if (style.display === "none") return true;
  // Hidden from sight for screen readers: a pixel, cut off.
  const { width, height } = element.getBoundingClientRect();
  if (style.position === "absolute" || style.position === "fixed") {
    if (width <= 1.5 && height <= 1.5 && style.overflow !== "visible") return true;
    if (style.clipPath === "inset(50%)" || style.clip === "rect(0px, 0px, 0px, 0px)") return true;
  }
  return Number(style.opacity) === 0;
}

const isPlainMatrix = (transform: string) => {
  if (transform === "none") return true;
  const { a, b, c, d } = new DOMMatrixReadOnly(transform);
  return Math.abs(a - 1) + Math.abs(b) + Math.abs(c) + Math.abs(d - 1) < 0.001;
};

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
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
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

/** The part of the page that a clip path leaves, when it is a plain rectangle. */
function clipOf(element: Element): Rect | undefined {
  const id = /^url\("?#([^")]+)"?\)$/.exec(getComputedStyle(element).clipPath)?.[1];
  const [rect, ...others] = id ? (document.getElementById(id)?.children ?? []) : [];
  if (!(rect instanceof SVGRectElement) || others.length > 0) return undefined;
  const matrix = (element as SVGGraphicsElement).getScreenCTM();
  if (!matrix) return undefined;
  const { x, y, width, height } = rect;
  const from = new DOMPoint(x.baseVal.value, y.baseVal.value).matrixTransform(matrix);
  return [from.x, from.y, width.baseVal.value * matrix.a, height.baseVal.value * matrix.d];
}

function drawings(
  parent: Element,
  within: string[],
  clip: Rect | undefined,
  found: RawKid[],
): void {
  for (const element of parent.children) {
    const style = getComputedStyle(element);
    if (style.display === "none" || Number(style.opacity) === 0) continue;
    const key = keyOf(element);
    const cut = clipOf(element) ?? clip;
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
      });
    } else if (element instanceof SVGGeometryElement) {
      const matrix = element.getScreenCTM();
      const data = pathOf(element);
      if (!matrix || !data || style.visibility === "hidden") continue;
      const { a, b, c, d, e, f } = matrix;
      found.push({
        is: "shape",
        key,
        data,
        matrix: [a, b, c, d, e, f],
        within,
        ...(cut && { clip: cut }),
      });
    } else if (element.tagName === "foreignObject") {
      for (const child of element.children) {
        const box = readBox(child);
        if (box) found.push(box);
      }
    } else if (element.tagName === "g" || element.tagName === "svg" || element.tagName === "a") {
      drawings(element, [...within, key], cut, found);
    }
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
  return text === "" ? undefined : { text, placeholder, ...sizeOf(text, style) };
}

/** Controls whose parts are the browser's own, unless a sheet takes them away. */
const drawn = ["checkbox", "radio", "range", "color", "file"];
/** Those that no sheet can take away: a date has its day, month and year in fields of its own. */
const dated = ["date", "datetime-local", "month", "time", "week"];

function isNative(element: Element, { appearance }: CSSStyleDeclaration): boolean {
  if (element instanceof HTMLProgressElement || element instanceof HTMLMeterElement)
    return appearance !== "none";
  if (!(element instanceof HTMLInputElement)) return false;
  return dated.includes(element.type) || (drawn.includes(element.type) && appearance !== "none");
}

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
  return lines.map((line) => line.replace(/\s+/g, " ").trim());
}

/** Text as the page shows it, where several spaces are one. */
function textOf(node: Text, style: CSSStyleDeclaration): RawText | undefined {
  const range = document.createRange();
  range.selectNodeContents(node);
  const lines = Array.from(range.getClientRects(), rectOf).filter(([, , width]) => width > 0);
  if (lines.length === 0) return undefined;
  const text = style.whiteSpace.startsWith("pre") ? node.data : node.data.replace(/\s+/g, " ");
  const parent = node.parentElement as Element;
  return {
    is: "text",
    key: keyOf(parent),
    text,
    lines,
    ...(lines.length > 1 && { broken: brokenText(node, range) }),
  };
}

function readBox(element: Element): RawBox | undefined {
  const style = getComputedStyle(element);
  if (isGone(element, style)) return undefined;
  const field = fieldOf(element, style);
  const kids: RawKid[] = [];
  if (element instanceof SVGSVGElement) drawings(element, [], undefined, kids);
  else if (!field) {
    for (const child of element.childNodes) {
      if (child instanceof Text) {
        const text = style.visibility === "hidden" ? undefined : textOf(child, style);
        if (text) kids.push(text);
      } else if (child instanceof HTMLBRElement) {
        kids.push({ is: "text", key: keyOf(element), text: "\n", lines: [] });
      } else if (child instanceof Element) {
        const box = readBox(child);
        if (box) kids.push(box);
      }
    }
  }
  const slot = element.getAttribute("data-slot");
  const role = element.getAttribute("role");
  const classes = element instanceof SVGElement ? element.getAttribute("class") : null;
  return {
    is: "box",
    key: keyOf(element),
    tag: element.tagName.toLowerCase(),
    ...(slot && { slot }),
    ...(role && { role }),
    ...(classes && { classes }),
    box: rectOf(element.getBoundingClientRect()),
    ...(!isPlainMatrix(style.transform) && !(element instanceof SVGElement) && { turned: true }),
    ...(field && { field }),
    ...(isNative(element, style) && { native: true }),
    ...(element instanceof HTMLImageElement && { image: element.currentSrc || element.src }),
    kids,
  };
}

/** Forgets the elements of an earlier page. */
export function forget(): void {
  keys = new WeakMap();
  known = [];
}

/** What is drawn in the first element that a selector finds, or in every one. */
export const read = (selector: string): (RawBox | null)[] =>
  Array.from(document.querySelectorAll(selector), (element) => readBox(element) ?? null);

/** The elements that have a visible `::before` or `::after`, by key, marked so that Node finds them. */
export function pseudos(): string[] {
  return known.flatMap((element, at) => {
    const found = (["before", "after"] as const).filter((which) => {
      const style = getComputedStyle(element, `::${which}`);
      if (style.content === "none" || style.content === "normal") return false;
      return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
    });
    if (found.length === 0 || !element.isConnected) return [];
    element.setAttribute("data-figma", String(at));
    return found.map((which) => `${at}::${which}`);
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

/** Reads an image as a PNG in base64, no larger than twice what is shown of it. */
export async function picture(source: string, width: number, height: number): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(
    1,
    Math.max((2 * width) / image.naturalWidth, (2 * height) / image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round((image.naturalWidth || width) * scale));
  canvas.height = Math.max(1, Math.round((image.naturalHeight || height) * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png").replace(/^data:image\/png;base64,/, "");
}

/** Nothing moves from now on, so a colour is there as soon as it is set. */
export function hold(): void {
  const style = document.createElement("style");
  style.textContent =
    "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";
  document.head.append(style);
}
