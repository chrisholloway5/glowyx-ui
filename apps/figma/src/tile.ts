/** Where things of different sizes lie beside and under one another. */

export interface Size {
  readonly width: number;
  readonly height: number;
}
export interface Tiled extends Size {
  /** The corner of each, from the corner of them all. */
  spots: readonly (readonly [x: number, y: number])[];
}

/** Under one another in so many columns, none much longer than the others. */
function inColumns(things: readonly Size[], columns: number, gap: number): Tiled {
  const total = things.reduce((sum, { height }) => sum + height + gap, 0);
  let [x, y, wide, far, deep] = [0, 0, 0, 0, 0];
  const spots = things.map(({ width, height }) => {
    if (y > 0 && y + height / 2 > total / columns) {
      x += wide + gap;
      y = 0;
      wide = 0;
    }
    const spot = [x, y] as const;
    y += height + gap;
    wide = Math.max(wide, width);
    far = Math.max(far, x + width);
    deep = Math.max(deep, y - gap);
    return spot;
  });
  return { spots, width: far, height: deep };
}

const MOST_COLUMNS = 16;
/** How much wider than high a window is. */
const WINDOW = 1.5;

/** In as many columns as let somebody see most of it at once. The order goes down and then to the right. */
export function tiled(things: readonly Size[], gap: number): Tiled {
  const far = ({ width, height }: Size) => Math.max(width, height * WINDOW);
  let best = inColumns(things, 1, gap);
  for (let columns = 2; columns <= Math.min(MOST_COLUMNS, things.length); columns += 1) {
    const next = inColumns(things, columns, gap);
    if (far(next) < far(best)) best = next;
  }
  return best;
}
