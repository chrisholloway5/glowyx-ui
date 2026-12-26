/**
 * The shadows of a box without a fill, as layers. In Figma they would be those of what is in the box, and
 * one inside the box could not be seen at all.
 */
import type { KitFrame, KitNode, KitShadow } from "../../apps/figma/src/kit.ts";
import { type Mask, maskLayer, plateOf, shapeMask } from "./masks.ts";
import type { Rect } from "./page/read.ts";
import { moved, pathData } from "./shapes.ts";

const round = (x: number) => Math.round(x * 100) / 100 + 0;
const NO_CORNERS = [0, 0, 0, 0] as const;
type Corners = readonly [number, number, number, number];

/** A frame over all of a box whose first layer hides a part of the second. */
const veiled = (
  [width, height]: readonly [number, number],
  mask: Mask,
  layer: KitNode,
): KitFrame => ({
  ...{ kind: "frame", name: "shadow", x: 0, y: 0, width: round(width), height: round(height) },
  ...{ across: "FIXED", down: "FIXED", loose: true, hold: ["STRETCH", "STRETCH"] },
  children: [maskLayer(mask, [width, height]), layer],
});

/** How far a shadow can be seen from its box. */
const reachOf = ({ x, y, blur, spread }: KitShadow) =>
  Math.ceil(Math.max(Math.abs(x), Math.abs(y)) + 1.5 * blur + Math.abs(spread)) + 1;

/**
 * The shadows of a box without a fill. In Figma they would be those of what is in the box, so they get a
 * plate to come from, and a mask that hides the plate: in CSS no shadow is seen inside its box.
 */
export function cast(
  shadows: readonly KitShadow[],
  style: string | undefined,
  [width, height]: readonly [number, number],
  radius: Corners,
): KitFrame {
  const far = Math.max(...shadows.map(reachOf));
  const all: Rect = [-far, -far, width + 2 * far, height + 2 * far];
  const data = `${plateOf(all, NO_CORNERS)} ${plateOf([0, 0, width, height], radius)}`;
  return veiled([width, height], shapeMask(data, "EVENODD", [0, 0, 0, 0]), {
    ...{ kind: "rect", name: "plate", x: 0, y: 0, width: round(width), height: round(height) },
    ...{ across: "FIXED", down: "FIXED", loose: true, hold: ["STRETCH", "STRETCH"] },
    fills: [{ kind: "solid", color: [0, 0, 0, 1] }],
    ...(radius.some((corner) => corner > 0) && { radius }),
    shadows,
    ...(style && { shadowStyle: style }),
  });
}

/** A shadow inside a box without a fill: all round a hole of the box's shape, blurred, and seen only in the box. */
export function dent(
  shadow: KitShadow,
  edge: number,
  [width, height]: readonly [number, number],
  radius: Corners,
): KitFrame {
  const { x, y, blur, spread, color, variable } = shadow;
  const less = (by: number) =>
    radius.map((corner) => Math.max(0, corner - by)) as unknown as Corners;
  const inside = plateOf([edge, edge, width - 2 * edge, height - 2 * edge], less(edge));
  const far = reachOf(shadow);
  const [wide, high] = [Math.max(0, width - 2 * spread), Math.max(0, height - 2 * spread)];
  const hole = plateOf([far + x + spread, far + y + spread, wide, high], less(spread));
  const [across, down] = [width + 2 * far, height + 2 * far];
  return veiled([width, height], shapeMask(inside, "NONZERO", [0, 0, 0, 0]), {
    ...{
      kind: "vector",
      name: "shape",
      x: -far,
      y: -far,
      width: round(across),
      height: round(down),
    },
    ...{ across: "FIXED", down: "FIXED", loose: true, hold: ["SCALE", "SCALE"] },
    paths: [
      {
        data: pathData(
          moved(`${plateOf([0, 0, across, down], NO_CORNERS)} ${hole}`, [1, 0, 0, 1, 0, 0]),
        ),
        rule: "EVENODD",
      },
    ],
    fills: [{ kind: "solid", color, ...(variable && { variable }) }],
    ...(blur > 0 && { blur }),
  });
}
