/**
 * What the masks of a sheet leave of a box, as layers of Figma. There a mask is a layer that hides those
 * above it where it has nothing itself, and masks that count together lie in one another.
 */
import type { KitNode, KitPaint, SolidPaint } from "../../apps/figma/src/kit.ts";
import { layersOf, type Patch, patchesOf } from "./backgrounds.ts";
import { rgbaOf } from "./colours.ts";
import { coloursOf, type Spot } from "./gradients.ts";
import { listed } from "./lengths.ts";
import type { Rect } from "./page/read.ts";

/** What of a box can be seen: all, nothing, where something is painted, or where both or either of two are. */
export type Mask =
  | "all"
  | "none"
  | { is: "painted"; patches: readonly Patch[] }
  | { is: "both" | "either"; of: readonly [Mask, Mask] };

/** A mask as a computed style gives it: a list for each property. */
export interface MaskCss {
  image: string;
  size: string;
  place: string;
  repeat: string;
  composite: string;
  origin: string;
  clip: string;
}

type Corners = readonly [number, number, number, number];

/** The parts of a box that a mask can be laid out in, by the sheet's word for them, from the box's corner. */
export type Rooms = Readonly<Record<string, Rect>>;
/** How round their corners are, where the box has round ones. */
export type Rounds = Readonly<Record<string, Corners>>;

const isRound = (corners: Corners) => corners.some((corner) => corner > 0);
const ink = (alpha: number): SolidPaint => ({ kind: "solid", color: [0, 0, 0, alpha] });
export const NO_CORNERS: Corners = [0, 0, 0, 0];

const both = (a: Mask, b: Mask): Mask => {
  if (a === "none" || b === "none") return "none";
  if (a === "all") return b;
  return b === "all" ? a : { is: "both", of: [a, b] };
};
const either = (a: Mask, b: Mask): Mask => {
  if (a === "all" || b === "all") return "all";
  if (a === "none") return b;
  return b === "none" ? a : { is: "either", of: [a, b] };
};

/** A paint that is as thick as another is thin. */
function thinned(fill: KitPaint): KitPaint | undefined {
  if (fill.kind === "image") return undefined;
  if (fill.kind === "solid") return ink(1 - fill.color[3]);
  const stops = fill.stops.map(({ at, color }) => ({ at, color: ink(1 - color[3]).color }));
  return { ...fill, stops };
}

const boxPath = ([x, y, width, height]: Rect) =>
  `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x} ${y + height} Z`;
const within = (whole: Rect, [x, y, width, height]: Rect) =>
  x <= whole[0] + 0.01 &&
  y <= whole[1] + 0.01 &&
  x + width >= whole[2] - 0.01 &&
  y + height >= whole[3] - 0.01;

/** Everything in a box but one patch. */
function besides({ part, fill, data, stroke }: Patch, [width, height]: Spot): Mask | undefined {
  const whole: Rect = [0, 0, width, height];
  if (!fill || stroke) return undefined;
  const rest = thinned(fill);
  if (!rest) return undefined;
  const hole = (path: string): Mask => ({
    is: "painted",
    patches: [{ part: whole, data: `${boxPath(whole)} ${path}`, rule: "EVENODD", fill: ink(1) }],
  });
  if (data !== undefined) return part && rest.kind === "solid" ? hole(data) : undefined;
  const inside: Mask =
    rest.kind === "solid" && rest.color[3] < 0.002
      ? "none"
      : { is: "painted", patches: [{ ...(part && { part }), fill: rest }] };
  return part && !within(whole, part) ? either(hole(boxPath(part)), inside) : inside;
}

/** What a mask hides, as a mask. */
function not(mask: Mask, size: Spot): Mask | undefined {
  if (typeof mask === "string") return mask === "all" ? "none" : "all";
  if (mask.is === "painted") {
    const parts = mask.patches.map((patch) => besides(patch, size));
    return parts.reduce((sum, part) => sum && part && both(sum, part), "all");
  }
  const [a, b] = mask.of.map((one) => not(one, size));
  if (!a || !b) return undefined;
  return mask.is === "both" ? either(a, b) : both(a, b);
}

/** One of a mask's pictures by itself. */
function pictureOf(css: MaskCss, at: number, rooms: Rooms, rounds: Rounds): Mask | undefined {
  // A list that is too short begins again.
  const own = (text: string) => {
    const list = listed(text);
    return list[at % (list.length || 1)] ?? "";
  };
  const whole = rooms["border-box"] as Rect;
  const [origin, clip] = [rooms[own(css.origin)] ?? whole, rooms[own(css.clip)] ?? whole];
  const image = own(css.image);
  if (image === "none") return "none";
  const colours = coloursOf(image).map((colour) => {
    const [, , , alpha] = rgbaOf(colour);
    return alpha < 0.002 ? undefined : ink(alpha);
  });
  const [x, y, width, height] = origin;
  const patches = patchesOf(
    image,
    { size: own(css.size), place: own(css.place), repeat: own(css.repeat) },
    { inside: [0, 0, width, height], size: [width, height] },
    colours,
    () => ink(0),
  );
  if (!patches) return undefined;
  if (patches.length === 0) return "none";
  const isAll = (patch: Patch) =>
    !patch.part && patch.fill?.kind === "solid" && patch.fill.color[3] > 0.998;
  const isWhole = within(whole, origin);
  const painted: Mask =
    isWhole && patches.some(isAll)
      ? "all"
      : {
          is: "painted",
          patches: patches.map((patch) => {
            if (isWhole && !patch.part) return patch;
            const [left, top, wide, high] = patch.part ?? [0, 0, width, height];
            return { ...patch, part: [left + x, top + y, wide, high] };
          }),
        };
  const isSame = origin.join() === clip.join();
  const corners = clip === whole ? NO_CORNERS : (rounds[own(css.clip)] ?? NO_CORNERS);
  if (isRound(corners)) {
    const plate = shapeMask(plateOf(clip, corners), "NONZERO", whole);
    return isSame && patches.some(isAll) ? plate : both(painted, plate);
  }
  const cut: Mask = within(whole, clip)
    ? "all"
    : { is: "painted", patches: [{ part: clip, fill: ink(1) }] };
  // What is laid out in a room and cut off at its edges is in it already.
  return isSame ? painted : both(painted, cut);
}

/** The mask of a box, or nothing when it is of a kind that has no equal in Figma. */
export function maskOf(css: MaskCss, rooms: Rooms, rounds: Rounds = {}): Mask | undefined {
  const [, , width = 0, height = 0] = rooms["border-box"] ?? [];
  const size: Spot = [width, height];
  const count = listed(css.image).length;
  const ways = listed(css.composite);
  let found = pictureOf(css, count - 1, rooms, rounds);
  for (let at = count - 2; at >= 0; at--) {
    const own = pictureOf(css, at, rooms, rounds);
    if (!own || !found) return undefined;
    const way = ways[at % (ways.length || 1)] ?? "add";
    if (way === "add") found = either(own, found);
    else if (way === "intersect") found = both(own, found);
    else if (way === "subtract") {
      const rest = not(found, size);
      found = rest && both(own, rest);
    } else if (own === "all" || own === "none") found = own === "all" ? not(found, size) : found;
    else if (found === "all" || found === "none") found = found === "all" ? not(own, size) : own;
    else return undefined;
  }
  // Nothing of a box is left outside its own corners, whatever the parts of its mask are.
  const outer = rounds["border-box"] ?? NO_CORNERS;
  return found && isRound(outer)
    ? both(found, shapeMask(plateOf([0, 0, width, height], outer), "NONZERO", [0, 0, ...size]))
    : found;
}

/** A box with round corners, as path data. Corners that are too large for it shrink. */
export function plateOf([x, y, width, height]: Rect, corners: Corners): string {
  const most = Math.min(width, height) / 2;
  const [a, b, c, d] = corners.map((corner) => Math.max(0, Math.min(corner, most))) as [
    ...[number, number, number, number],
  ];
  const [right, bottom] = [x + width, y + height];
  const bend = (corner: number, across: number, down: number) =>
    corner > 0 ? ` A ${corner} ${corner} 0 0 1 ${across} ${down}` : "";
  return [
    `M ${x + a} ${y} L ${right - b} ${y}${bend(b, right, y + b)}`,
    `L ${right} ${bottom - c}${bend(c, right - c, bottom)}`,
    `L ${x + d} ${bottom}${bend(d, x, bottom - d)}`,
    `L ${x} ${y + a}${bend(a, x + a, y)} Z`,
  ].join(" ");
}

/** A mask that lets through what lies in a shape. */
export const shapeMask = (data: string, rule: "NONZERO" | "EVENODD", box: Rect): Mask => ({
  is: "painted",
  patches: [{ part: box, data, ...(rule === "EVENODD" && { rule }), fill: ink(1) }],
});

/** A frame of this size that shows nothing itself. */
const framed = (name: string, [width, height]: Spot, children: readonly KitNode[]): KitNode => ({
  ...{ kind: "frame", name, x: 0, y: 0, width, height, across: "FIXED", down: "FIXED" },
  ...{ loose: true, hold: ["STRETCH", "STRETCH"], children },
});

function shown(mask: Mask, size: Spot): KitNode[] {
  const whole: Rect = [0, 0, ...size];
  if (mask === "none") return [];
  if (mask === "all") return layersOf([{ fill: ink(1) }], { inside: whole, size });
  if (mask.is === "painted") return layersOf(mask.patches, { inside: whole, size });
  const [a, b] = mask.of;
  if (mask.is === "either") return [...shown(a, size), ...shown(b, size)];
  return [framed("both", size, [maskLayer(a, size), ...shown(b, size)])];
}

/** The layer that hides those above it as a mask of the sheet does. */
export function maskLayer(mask: Mask, size: Spot): KitNode {
  const layers = shown(mask, size);
  const [only] = layers;
  const node = layers.length === 1 && only ? only : framed("mask", size, layers);
  return { ...node, name: "mask", masks: "ALPHA" };
}
