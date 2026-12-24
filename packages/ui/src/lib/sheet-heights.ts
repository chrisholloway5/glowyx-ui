/**
 * A height at which a Bottom Sheet rests. A number from 0 to 1 is a share of the screen, a larger one
 * is in px, and a text has its unit: `"20rem"` or `"320px"`.
 */
export type SnapPoint = number | string;

/** What the heights are measured against, in px. */
export interface SheetBox {
  /** The height of the screen. */
  screen: number;
  /** The height of the whole sheet, which is that of its content, or nearly the screen's. */
  sheet: number;
  /** The size of `1rem`. */
  rem: number;
}

export interface SheetHeight {
  point: SnapPoint;
  /** How much of the sheet shows, in px. */
  height: number;
}

/** A screen to put points of different kinds in order before anything has been measured. */
const usual = { screen: 800, sheet: Number.POSITIVE_INFINITY, rem: 16 };

/** How much of the sheet shows at a point, in px. `null` for a point that says nothing. */
export function heightOfPoint(point: SnapPoint, { screen, sheet, rem }: SheetBox): number | null {
  let height: number;
  if (typeof point === "number") height = point <= 1 ? point * screen : point;
  else {
    const [, amount, unit] = /^(\d+(?:\.\d+)?|\.\d+)(px|rem)$/.exec(point.trim()) ?? [];
    if (!amount) return null;
    height = Number(amount) * (unit === "rem" ? rem : 1);
  }
  return Number.isFinite(height) ? Math.min(Math.max(0, height), sheet, screen) : null;
}

/** The highest of the points as a CSS length, inside a size container as high as the screen. */
export function highestPoint(points: readonly SnapPoint[]): string {
  const lengths = points.map((point) => {
    if (typeof point === "string") return point;
    return point <= 1 ? `${point * 100}cqh` : `${point}px`;
  });
  return `max(${lengths.join(", ")})`;
}

/** The points from the lowest to the highest, without those that say nothing. */
export function sortSnapPoints(points: readonly SnapPoint[]): SnapPoint[] {
  return points
    .flatMap((point) => {
      const height = heightOfPoint(point, usual);
      return height === null ? [] : [{ point, height }];
    })
    .sort((a, b) => a.height - b.height)
    .map(({ point }) => point);
}

/**
 * The heights that a sheet really has, lowest first. No point goes higher than the content, so several
 * can come to the same height: they are one then, and the last of them stays.
 */
export function sheetHeights(points: readonly SnapPoint[], box: SheetBox): SheetHeight[] {
  if (box.screen <= 0 || box.sheet <= 0) return [];
  const heights: SheetHeight[] = [];
  for (const point of points) {
    const height = heightOfPoint(point, box);
    if (height !== null) heights.push({ point, height });
  }
  heights.sort((a, b) => a.height - b.height);
  return heights.filter(({ height }, at) => {
    const next = heights[at + 1];
    return !next || next.height - height > 1;
  });
}

/** Which of the heights a sheet stands at: the one of its point, or the nearest to it. */
export function heightAt(heights: readonly SheetHeight[], point: SnapPoint, box: SheetBox): number {
  const exact = heights.findIndex((each) => Object.is(each.point, point));
  if (exact !== -1) return exact;
  const wanted = heightOfPoint(point, box) ?? 0;
  let nearest = 0;
  heights.forEach(({ height }, at) => {
    const best = heights[nearest]?.height ?? 0;
    if (Math.abs(height - wanted) < Math.abs(best - wanted)) nearest = at;
  });
  return nearest;
}
