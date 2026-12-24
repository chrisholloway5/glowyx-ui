import type { MoneyAmount } from "./money.js";

/**
 * The seats of a hall, a bus or a plane as plain data, and the rules for choosing among them. Pure
 * functions, so that a server can check a booking by the same rules as the page. They remember what
 * they found out about a list: hand on a new one instead of changing it.
 */

export type SeatStatus = "free" | "taken" | "held" | "blocked";

export interface Seat {
  id: string;
  /** What stands on the row: "F". */
  row: string;
  number: number | string;
  /** The middle of the seat, in seat widths from the left. */
  x: number;
  /** The same from the front, where the stage is. */
  y: number;
  /** The id of its part of the hall, such as one with its own price. "" when there is only one. */
  zone: string;
  /** Everything but "free" counts as taken. */
  status: SeatStatus;
  price?: MoneyAmount | undefined;
  /** "wheelchair" and "companion" are never given as best seats unasked. Other words are yours. */
  note?: string | undefined;
}

export type SeatDirection = "left" | "right" | "up" | "down";

export interface SeatBlockOptions {
  /** How many rows, named A to Z, AA and on, or their names from the front. */
  rows: number | readonly string[];
  perRow: number;
  /** The seats, counted from the left, that an aisle of one seat's width comes after. */
  aisleAfter?: number | readonly number[] | undefined;
  /** Default `""`. It goes into the ids too: "stalls-F-12". */
  zone?: string | undefined;
  /** Where the first seat of the first row stands. Default the corner, `{ x: 0, y: 0 }`. */
  origin?: { x: number; y: number } | undefined;
  /** How many seat widths the ends of a row are nearer to the stage than its middle. Default `0`. */
  curve?: number | undefined;
  /** Where 1 is: at the left, at the right, or in the middle with the odd ones to the left. Default `"left"`. */
  numbering?: "left" | "right" | "odd-even" | undefined;
  /** The lowest number, for a block beside another one. Default `1`. */
  firstNumber?: number | undefined;
}

export interface BestSeatsOptions {
  /** Looks in this zone only. Without it a group still isn't spread over two. */
  zone?: string | undefined;
  /** With `false` a group that finds no seats side by side is split. Default `true`. */
  together?: boolean | undefined;
  /** Only places with one of these notes, and at least one of each: `["wheelchair", "companion"]`. */
  notes?: readonly string[] | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV !== "production") console.warn(`Glowyx UI: ${message}`);
  } catch {
    // No bundler, so no process: nobody is developing here.
  }
}

/** 0 is A, 25 is Z, 26 is AA. */
const letters = (index: number): string =>
  (index < 26 ? "" : letters(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26));

/** The seats of one block, all of them free. Several blocks in one list make a hall. */
export function seatBlock({
  rows,
  perRow,
  aisleAfter = [],
  zone = "",
  origin = { x: 0, y: 0 },
  curve = 0,
  numbering = "left",
  firstNumber = 1,
}: SeatBlockOptions): Seat[] {
  const names =
    typeof rows === "number" ? Array.from({ length: rows }, (_, i) => letters(i)) : rows;
  const aisles = typeof aisleAfter === "number" ? [aisleAfter] : aisleAfter;
  const places = Array.from(
    { length: perRow },
    (_, i) => i + aisles.filter((after) => after <= i && after > 0).length,
  );
  const half = (places.at(-1) ?? 0) / 2;
  // The odd numbers have the seat in the middle when there is one.
  const odd = Math.ceil(perRow / 2);
  const numberOf = (i: number) => {
    if (numbering === "right") return perRow - 1 - i;
    if (numbering === "left") return i;
    return i < odd ? (odd - 1 - i) * 2 : (i - odd) * 2 + 1;
  };
  return names.flatMap((row, back) =>
    places.map((x, i) => {
      const number = firstNumber + numberOf(i);
      const aside = half ? (x - half) / half : 0;
      return {
        id: [zone, row, number].filter((part) => part !== "").join("-"),
        row,
        number,
        x: origin.x + x,
        y: origin.y + back + curve * (1 - aside * aside),
        zone,
        status: "free",
      };
    }),
  );
}

interface Plan {
  byId: ReadonlyMap<string, Seat>;
  /** Seats side by side, from one aisle to the next. */
  runs: readonly (readonly Seat[])[];
}

/** Two seats of a row stand side by side when their middles are less than this apart. An aisle is 2. */
const BESIDE = 1.5;

const distance = (a: Pick<Seat, "x" | "y">, b: Pick<Seat, "x" | "y">) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** By where they stand, since numbers may be odd and even, and a row may be curved or a circle. */
function runsOf(row: readonly Seat[]): Seat[][] {
  const beside = new Map(
    row.map((seat) => [
      seat,
      row
        .filter((other) => other !== seat && distance(seat, other) < BESIDE)
        .sort((a, b) => distance(seat, a) - distance(seat, b))
        .slice(0, 2),
    ]),
  );
  const left = new Set([...row].sort((a, b) => a.x - b.x));
  const runs: Seat[][] = [];
  // From the ends first. What is left after them are circles, which begin anywhere.
  const ends = [...left].filter((seat) => (beside.get(seat)?.length ?? 0) < 2);
  for (const start of [...ends, ...left]) {
    const run: Seat[] = [];
    for (let seat: Seat | undefined = start; seat && left.delete(seat); ) {
      run.push(seat);
      seat = beside.get(seat)?.find((other) => left.has(other));
    }
    if (run.length > 0) runs.push(run);
  }
  return runs;
}

const plans = new WeakMap<readonly Seat[], Plan>();

/** Made once for a list, since the arrow keys ask at every press. */
function planOf(seats: readonly Seat[]): Plan {
  const known = plans.get(seats);
  if (known) return known;

  const byId = new Map<string, Seat>();
  const rows = new Map<string, Seat[]>();
  const twice = new Set<string>();
  for (const seat of seats) {
    if (byId.has(seat.id)) twice.add(seat.id);
    else byId.set(seat.id, seat);
    const row = rows.get(seat.row);
    if (row) row.push(seat);
    else rows.set(seat.row, [seat]);
  }
  if (twice.size > 0) {
    const some = [...twice].slice(0, 3).map((id) => `"${id}"`);
    warn(`${twice.size} ids stand on more than one seat: ${some.join(", ")}. Give each its own.`);
  }
  const plan = { byId, runs: [...rows.values()].flatMap(runsOf) };
  plans.set(seats, plan);
  return plan;
}

const directions: Record<SeatDirection, readonly [x: number, y: number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};

/** Below this two distances are one, whatever floating point says. */
const HAIR = 1e-6;

/**
 * The seat an arrow key goes to: the nearest within 45 degrees of its direction, whether it is free
 * or not, and the same one at the edge. To the left and right it keeps to the row, also a curved one.
 */
export function nextSeat(seats: readonly Seat[], id: string, direction: SeatDirection): string {
  const from = planOf(seats).byId.get(id);
  if (!from) return id;
  const [dx, dy] = directions[direction];
  // Between two that are equally near, up takes the left one and down the right one: up and down
  // again is then where one was.
  const side = direction === "up" ? -1 : 1;

  let nearest: Seat | undefined;
  let inRow: Seat | undefined;
  const isNearer = (seat: Seat, than: Seat | undefined) => {
    if (!than) return true;
    const less = distance(from, than) - distance(from, seat);
    return Math.abs(less) < HAIR ? (seat.x - than.x) * side > HAIR : less > 0;
  };
  for (const seat of seats) {
    const along = (seat.x - from.x) * dx + (seat.y - from.y) * dy;
    const across = Math.abs((seat.x - from.x) * dy + (seat.y - from.y) * dx);
    if (along < HAIR || across > along + HAIR) continue;
    if (isNearer(seat, nearest)) nearest = seat;
    if (dy === 0 && seat.row === from.row && isNearer(seat, inRow)) inRow = seat;
  }
  if (!nearest) return id;
  // In a curved row the seat before the neighbour is nearer than the neighbour. But a row of the same
  // name in the balcony, or on the other side of an arena, is far off.
  const keeps = inRow && distance(from, inRow) <= 3 * distance(from, nearest);
  return (keeps ? inRow : nearest)?.id ?? id;
}

/** Kept for people who need them. */
const isReserved = (seat: Seat) => seat.note === "wheelchair" || seat.note === "companion";

/** The seats of a run that stay free and have nobody free beside them, next to one that is `chosen`. */
function lonelyIn(run: readonly Seat[], chosen: ReadonlySet<Seat>): Seat[] {
  const isFree = (seat: Seat | undefined) => seat?.status === "free" && !chosen.has(seat);
  return run.filter((seat, i) => {
    const [before, after] = [run[i - 1], run[i + 1]];
    const isLeft = (before && chosen.has(before)) || (after && chosen.has(after));
    return isLeft && isFree(seat) && !isReserved(seat) && !isFree(before) && !isFree(after);
  });
}

/**
 * The ids of the free seats that a choice would leave alone, which nobody buys. Not one that was
 * alone before, nor the last one of a row where everything else is gone.
 */
export function lonelySeats(seats: readonly Seat[], chosen: readonly string[]): string[] {
  const { byId, runs } = planOf(seats);
  const own = new Set(chosen.flatMap((id) => byId.get(id) ?? []));
  const rowOf = (seat: Seat) => JSON.stringify([seat.zone, seat.row]);
  const lonely = runs.flatMap((run) => lonelyIn(run, own));
  if (lonely.length === 0) return [];
  const left = new Map<string, number>();
  for (const seat of seats) {
    if (seat.status !== "free" || own.has(seat)) continue;
    left.set(rowOf(seat), (left.get(rowOf(seat)) ?? 0) + 1);
  }
  return lonely.filter((seat) => (left.get(rowOf(seat)) ?? 0) > 1).map(({ id }) => id);
}

/** A seat that nobody buys weighs as much as one that is so many seat widths from the best place. */
const LONELY = 2;

/**
 * The ids of the best free seats side by side: nearest to the middle of the zone, a third of the way
 * back from the front. `null` when there are none. With `together: false` a group may then be split:
 * tell people before you do.
 */
export function bestSeats(
  seats: readonly Seat[],
  count: number,
  { zone, together = true, notes }: BestSeatsOptions = {},
): string[] | null {
  if (!(count >= 1)) return [];
  const { runs } = planOf(seats);
  const area = zone === undefined ? seats : seats.filter((seat) => seat.zone === zone);
  if (area.length < count) return null;
  let [left, right, front, back] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { x, y } of area) {
    [left, right] = [Math.min(left, x), Math.max(right, x)];
    [front, back] = [Math.min(front, y), Math.max(back, y)];
  }
  const middle = { x: (left + right) / 2, y: front + (back - front) / 3 };

  const given = new Set<Seat>();
  const isOpen = (seat: Seat) =>
    seat.status === "free" &&
    !given.has(seat) &&
    (zone === undefined || seat.zone === zone) &&
    (notes ? notes.includes(seat.note ?? "") : !isReserved(seat));

  /** The best `size` seats side by side near `target`, or null. */
  const find = (size: number, target: { x: number; y: number }): Seat[] | null => {
    let best: Seat[] | null = null;
    let least = Infinity;
    for (const run of runs) {
      let open = 0;
      for (const [i, seat] of run.entries()) {
        const goesOn = open > 0 && run[i - 1]?.zone === seat.zone;
        open = isOpen(seat) ? (goesOn ? open + 1 : 1) : 0;
        if (open < size) continue;
        const group = run.slice(i + 1 - size, i + 1);
        if (
          notes?.some((note) => group.length >= notes.length && !group.some((s) => s.note === note))
        )
          continue;
        const away = group.reduce((sum, each) => sum + distance(each, target), 0) / size;
        // The lonely ones only for a group that could be the best without them.
        if (away >= least - HAIR) continue;
        const cost = away + LONELY * lonelyIn(run, new Set([...given, ...group])).length;
        if (cost < least - HAIR) [best, least] = [group, cost];
      }
    }
    return best;
  };

  const whole = Math.floor(count);
  const group = find(whole, middle);
  if (group) return group.map(({ id }) => id);
  if (together) return null;

  let target = middle;
  while (given.size < whole) {
    const rest = whole - given.size;
    const sizes = Array.from({ length: rest }, (_, i) => rest - i);
    // Nobody sits alone if two smaller groups can do without.
    const alone = (size: number) => Number(size === 1 || rest - size === 1);
    let part: Seat[] | null = null;
    for (const size of sizes.sort((a, b) => alone(a) - alone(b) || b - a)) {
      part = find(size, target);
      if (part) break;
    }
    if (!part) return null;
    for (const seat of part) given.add(seat);
    const sum = part.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
    target = { x: sum.x / part.length, y: sum.y / part.length };
  }
  return [...given].map(({ id }) => id);
}
