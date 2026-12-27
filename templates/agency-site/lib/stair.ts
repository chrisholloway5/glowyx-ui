/*
 * What a stair is made of, in centimetres: how many steps, how high one is (its rise) and how far it is from the
 * edge of one to the edge of the next (its going). Runs on the server and in the browser.
 */

export interface Stair {
  steps: number;
  rise: number;
  going: number;
  /** A landing after each so many steps. */
  landing?: number | undefined;
}

/** How long a landing is: a stride and a bit. */
const LANDING = 100;

/** Two rises and a going are one stride, between 60 and 65 cm. François Blondel wrote it down in 1675. */
export const STRIDE = 63;
export const strideOf = ({ rise, going }: Stair) => 2 * rise + going;

const landingsOf = ({ steps, landing }: Stair) =>
  landing ? Math.max(0, Math.ceil(steps / landing) - 1) : 0;

export const heightOf = ({ steps, rise }: Stair) => steps * rise;
/** Along the ground, pulled straight, with its landings. */
export const lengthOf = (stair: Stair) => stair.steps * stair.going + landingsOf(stair) * LANDING;

/**
 * The shape of a stair from the side, as an SVG path with a unit to the centimetre: it goes down from the upper left
 * corner at 0,0, and everything below its steps belongs to it.
 */
export function profileOf(stair: Stair): string {
  const { steps, rise, going, landing } = stair;
  const parts: string[] = ["M0 0"];
  for (let step = 1; step <= steps; step++) {
    const long = landing && step % landing === 0 && step < steps ? LANDING : 0;
    parts.push(`h${round(going + long)}v${round(rise)}`);
  }
  return `${parts.join("")}H0z`;
}
const round = (value: number) => Math.round(value * 100) / 100;

export interface Sketch extends Stair {
  /** What it was drawn for: from floor to floor, and along the wall. */
  height: number;
  room: number;
  /** From the first edge to the last, in centimetres. The last step is the upper floor. */
  length: number;
  /** Whether it is as long as there is room, or has to turn. */
  fits: boolean;
}

/** From these on people stumble, or climb. */
const LOWEST = 15;
const HIGHEST = 19;

/**
 * A first idea of a stair between two floors: as near as can be to steps of 17.5 cm, within the room there is. All
 * in centimetres.
 */
export function sketchOf(height: number, room: number): Sketch {
  const all: Sketch[] = [];
  for (let steps = Math.ceil(height / HIGHEST); steps <= Math.floor(height / LOWEST); steps++) {
    const rise = height / steps;
    const going = STRIDE - 2 * rise;
    const length = (steps - 1) * going;
    all.push({ height, room, steps, rise, going, length, fits: length <= room });
  }
  const best = (some: readonly Sketch[]) =>
    [...some].sort((a, b) => Math.abs(a.rise - 17.5) - Math.abs(b.rise - 17.5))[0];
  const sketch = best(all.filter(({ fits }) => fits)) ?? best(all);
  if (!sketch) throw new Error(`no stair for a height of ${height} cm`);
  return sketch;
}

/** How high a storey can be on the drawing board, and how much room there is, both in centimetres. */
export const limits = { height: { min: 220, max: 400 }, room: { min: 200, max: 700 } };

/** A sketch as it stands in an address, "273-420", and back. Nothing where somebody has changed it to nonsense. */
export const addressOfSketch = ({ height, room }: Sketch) => `${height}-${room}`;
export function sketchIn(address: string | null): Sketch | undefined {
  const [height = 0, room = 0] =
    /^(\d{3})-(\d{3})$/
      .exec(address ?? "")
      ?.slice(1)
      .map(Number) ?? [];
  const isIn = (value: number, { min, max }: { min: number; max: number }) =>
    value >= min && value <= max;
  return isIn(height, limits.height) && isIn(room, limits.room)
    ? sketchOf(height, room)
    : undefined;
}
