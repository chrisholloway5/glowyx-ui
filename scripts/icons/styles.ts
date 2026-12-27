/**
 * The styles of the icon set, all computed from one drawing. The line styles stay strokes; the solid
 * style is one filled outline; duotone puts a pale tone under the outline style.
 */
import { type Drawing, isBadge, type Shape } from "./drawing.ts";
import {
  distance,
  distanceToPoints,
  flatten,
  isInside,
  keepWhere,
  line,
  type Point,
  pointAt,
  type Subpath,
  toPathData,
} from "./geometry.ts";
import { Region } from "./regions.ts";

export const styles = ["outline", "thin", "bold", "solid", "duotone"] as const;
export type Style = (typeof styles)[number];

/** The numbers of the set's language. docs/icons.md gives the reasons. */
export const pens = {
  thin: 1,
  outline: 1.5,
  bold: 2.25,
  /** Lines beside the mass in the solid style, and whole drawings that have no mass. */
  beside: 2.25,
  heavy: 3,
  /** Lines that are marked as fine, where the pen is thicker: letters stay open. */
  fine: 1.75,
  /** The pale line behind a duotone drawing that has no mass. */
  halo: 5,
};
/** How opaque duotone's pale mass and its soft lines are. */
export const TONE = 0.25;
export const SOFT = 0.4;

/** How a style is drawn: up to three paths, from the back to the front. */
export interface Art {
  /** Pale: filled, or stroked where it has a width. */
  tone?: { d: string; opacity: number; width?: number };
  stroke?: { d: string; width: number };
  /** Filled with the even-odd rule. */
  fill?: string;
}

/** Whether a drawing is lines alone, with nothing to fill. */
export const isLinesOnly = (shapes: readonly Shape[]) =>
  !shapes.some((shape) => shape.role === "body" && shape.only !== "lines");

const isClosed = (shape: Shape) => shape.role !== "cut" && shape.role !== "line";

/** A test for points where a line of some width would come too near to a shape in front. */
function blocker(
  front: Shape,
  width: number,
  frontWidth: number,
): ((point: Point) => boolean) | undefined {
  if (front.clear === undefined) return;
  if (Array.isArray(front.clear)) {
    const outlines = front.clear.map((subpath) => flatten(subpath));
    // The place is made for the pen of the outline style: a line in it that gets thicker needs more.
    const reach = width / 2 + (front.role === "dot" ? 0 : (frontWidth - pens.outline) / 2);
    return (point) =>
      isInside(point, outlines) ||
      outlines.some((points) => distanceToPoints(point, points) < reach);
  }
  const outlines = front.subpaths.map((subpath) => flatten(subpath));
  // A dot has no pen around it.
  const reach = front.clear + width / 2 + (front.role === "dot" ? 0 : frontWidth / 2);
  return (point) =>
    (isClosed(front) && isInside(point, outlines)) ||
    outlines.some((points) => distanceToPoints(point, points) < reach);
}

/** What is left of a shape's line, or of a dot, when all that is in front of it has its gap. */
function cutBack(
  shape: Shape,
  inFront: readonly Shape[],
  width: number,
  widthOf: (front: Shape) => number,
): Shape[] {
  // Outline says whether a dot stays: bold, with its wider gap, would take a cat's eye away.
  const pen = (one: number) => (shape.role === "dot" ? Math.min(one, pens.outline) : one);
  const blockers = inFront
    .filter((front) => front.group !== shape.group)
    .map((front) => blocker(front, pen(width), pen(widthOf(front))))
    .filter((test) => test !== undefined);
  if (blockers.length === 0) return [shape];
  const blocked = (point: Point) => blockers.some((test) => test(point));
  if (shape.role === "dot") {
    return flatten(shape.subpaths[0] as Subpath).some(blocked) ? [] : [shape];
  }
  const subpaths = keepWhere(shape.subpaths, blocked);
  return subpaths.length > 0 ? [{ ...shape, subpaths }] : [];
}

/** The shapes of the line styles, with what lies behind others cut back to leave the gap. */
export function visibleShapes(
  shapes: readonly Shape[],
  width: number,
  widthOf: (front: Shape) => number = () => width,
): Shape[] {
  const drawn = shapes.filter((shape) => shape.only !== "solid");
  return drawn.flatMap((shape, index) => cutBack(shape, drawn.slice(index + 1), width, widthOf));
}

/** What a shape in front takes away from the filled shapes behind it. */
function clearing(front: Shape, width: number): Region | undefined {
  if (front.clear === undefined) return;
  if (Array.isArray(front.clear)) return Region.fill(front.clear);
  const pen = front.role === "dot" ? 0 : width;
  const around = Region.stroke(front.subpaths, pen + 2 * front.clear);
  return isClosed(front) ? around.plus(Region.fill(front.subpaths)) : around;
}

/**
 * Lays shapes over one another from the back to the front. Before each group, what lies behind it is
 * cut back to its gap; `lay` then adds or takes away its shapes one by one.
 */
function layered(
  shapes: readonly Shape[],
  widthOf: (shape: Shape) => number,
  lay: (behind: Region, shape: Shape) => Region,
): Region {
  let ink = Region.empty();
  let group: number | undefined;
  for (const shape of shapes) {
    if (shape.group !== group) {
      group = shape.group;
      for (const front of shapes.filter((other) => other.group === group)) {
        const gap = clearing(front, widthOf(front));
        if (gap) ink = ink.minus(gap);
      }
    }
    ink = lay(ink, shape);
  }
  return ink;
}

/**
 * A cut that ends on the edge of a body goes on past it in the solid style, or its round tips would
 * leave two spikes there.
 */
function pastEdges(cut: Shape, bodies: readonly Shape[]): Subpath[] {
  const edges = bodies.flatMap(({ subpaths }) => subpaths.map((subpath) => flatten(subpath)));
  const onEdge = (point: Point) => edges.some((edge) => distanceToPoints(point, edge) < 0.1);
  return cut.subpaths.map((subpath) => {
    const first = subpath.segments[0];
    const last = subpath.segments.at(-1);
    if (subpath.closed || !first || !last) return subpath;
    const segments = [...subpath.segments];
    const further = (end: Point, inner: Point): Point => {
      const by = 1.5 / Math.max(1e-6, distance(end, inner));
      return [end[0] + (end[0] - inner[0]) * by, end[1] + (end[1] - inner[1]) * by];
    };
    if (onEdge(first.from)) {
      segments.unshift(line(further(first.from, pointAt(first, 0.05)), first.from));
    }
    if (onEdge(last.to)) segments.push(line(last.to, further(last.to, pointAt(last, 0.95))));
    return { segments, closed: false };
  });
}

/** The solid style: the mass with everything that lies on it taken out, and the lines beside it. */
export function solidRegion(shapes: readonly Shape[]): Region {
  const widthOf = ({ role }: Shape) => (role === "body" ? pens.outline : pens.beside);
  const drawn = shapes.filter((shape) => shape.only !== "lines");
  // A line is cut back as in the line styles, so that it ends round and leaves no crumbs.
  const solid = drawn.flatMap((shape, index) =>
    shape.role === "line" ? cutBack(shape, drawn.slice(index + 1), pens.beside, widthOf) : [shape],
  );
  /** What some of the shapes leave behind when the holes and the cuts are taken out of it. */
  const inkOf = (lay: (behind: Region, shape: Shape) => Region) =>
    layered(solid, widthOf, (behind, shape) => {
      if (shape.role === "hole") return behind.minus(Region.fill(shape.subpaths));
      if (shape.role !== "cut") return lay(behind, shape);
      const bodies = solid.slice(0, solid.indexOf(shape)).filter(({ role }) => role === "body");
      return behind.minus(Region.stroke(pastEdges(shape, bodies), pens.outline));
    });
  const layBody = (behind: Region, { role, subpaths }: Shape) =>
    role === "body"
      ? behind.plus(Region.fill(subpaths)).plus(Region.stroke(subpaths, pens.outline))
      : behind;
  const has = (some: Shape["role"]) => solid.some(({ role }) => role === some);
  const mass = inkOf(layBody);
  // A dot is taken out of the mass, or of another dot, and is ink where there is none.
  const dotted = has("dot")
    ? inkOf((behind, shape) => {
        if (shape.role !== "dot") return layBody(behind, shape);
        const inside = Region.fill(shape.subpaths);
        return behind.minus(inside).plus(inside.minus(behind));
      })
    : mass;
  if (!has("line")) return dotted;
  const lines = inkOf((behind, { role, subpaths }) =>
    role === "line" ? behind.plus(Region.stroke(subpaths, pens.beside)) : behind,
  );
  // On a line beside the mass a dot stays: only what it took out of the mass is taken out of lines.
  return dotted.plus(has("dot") ? lines.minus(mass.minus(dotted)) : lines);
}

/** Duotone's pale part: the mass without its holes, cut back where something stands in front. */
function toneRegion(shapes: readonly Shape[]): Region {
  return layered(
    shapes.filter((shape) => shape.only !== "solid"),
    () => pens.outline,
    (behind, { role, subpaths }) => {
      if (role === "body") return behind.plus(Region.fill(subpaths));
      if (role === "hole") return behind.minus(Region.fill(subpaths));
      return behind;
    },
  );
}

const pathOf = (shapes: readonly Shape[]) =>
  toPathData(
    shapes.flatMap((shape) => shape.subpaths),
    2,
  );

/** The paths that draw a drawing in a style. */
export function art({ shapes }: Pick<Drawing, "shapes">, style: Style): Art {
  const linesOnly = isLinesOnly(shapes);
  if (style === "solid" && !linesOnly) {
    return { fill: toPathData(solidRegion(shapes).outline()) };
  }
  const width = style === "solid" ? pens.heavy : style === "duotone" ? pens.outline : pens[style];
  // Thin is cut back like outline: with a finer pen, crumbs would show that outline doesn't have.
  const reach = Math.max(width, pens.outline);
  // Beside lines alone, a badge stays as thick as beside a mass: a heavy one runs together.
  const penOf = (shape: Shape) =>
    shape.fine
      ? Math.min(width, pens.fine)
      : style === "solid" && isBadge(shape)
        ? pens.beside
        : width;
  const isLight = (shape: Shape) => penOf(shape) < width;
  const visible = visibleShapes(shapes, reach, (shape) => Math.max(penOf(shape), pens.outline));
  const isSoft = (shape: Shape) => style === "duotone" && shape.soft === true;
  const lines = visible.filter((shape) => shape.role !== "dot" && !isSoft(shape));
  const strokes = pathOf(lines.filter((shape) => !isLight(shape)));
  const lighter = [pens.beside, pens.fine].map((pen) => {
    const same = lines.filter((shape) => isLight(shape) && penOf(shape) === pen);
    const subpaths = same.flatMap((shape) => shape.subpaths);
    return subpaths.length > 0 ? toPathData(Region.stroke(subpaths, pen).outline()) : "";
  });
  const fill = pathOf(visible.filter((shape) => shape.role === "dot")) + lighter.join("");
  const drawn: Art = {
    ...(strokes && { stroke: { d: strokes, width } }),
    ...(fill && { fill }),
  };
  if (style !== "duotone") return drawn;
  const soft = pathOf(visible.filter(isSoft));
  if (soft) return { tone: { d: soft, width, opacity: SOFT }, ...drawn };
  if (linesOnly) {
    return { tone: { d: strokes, width: pens.halo, opacity: TONE }, ...drawn };
  }
  return { tone: { d: toPathData(toneRegion(shapes).outline()), opacity: TONE }, ...drawn };
}

/** The elements that draw it, for inside an svg element. */
export function markup({ tone, stroke, fill }: Art, color = "currentColor"): string {
  const pen = (width: number) =>
    `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
  const paint = `fill="${color}" fill-rule="evenodd"`;
  let text = "";
  if (tone) {
    text += `<path opacity="${tone.opacity}" ${tone.width ? pen(tone.width) : paint} d="${tone.d}"/>`;
  }
  if (stroke) text += `<path ${pen(stroke.width)} d="${stroke.d}"/>`;
  if (fill) text += `<path ${paint} d="${fill}"/>`;
  return text;
}

/** A whole SVG file. */
export const svg = (drawn: Art) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${markup(drawn)}</svg>\n`;
