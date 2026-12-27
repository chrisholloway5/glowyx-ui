import { addDays, type PlainDate, toInstant } from "glowyx-ui";
import { hours, kitchen, tables } from "@/content/house";
import { dayOf } from "./moments";
import { drivesTo, type Line, type Sums, sumsOf, timesFor, type Way } from "./orders";
import { priceOf } from "./prices";
import { chairsOf, type FreeTime, freeTimes, openTimes, type Sitting } from "./tables";

/**
 * Stands in for your server. Put a request into each of the functions below, and take out the rest. `addressOf`
 * is in content/site.ts, and adds the path that the site stands below:
 *
 *   const answer = await fetch(addressOf("/api/tables?people=2"), { signal });
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *   return await answer.json();
 *
 * Until then every booking and every order stays in this browser, and nobody hears of it. Three addresses show
 * what else can happen: slow@example.com waits for five seconds, offline@example.com gets no answer, and with
 * lost@example.com what was sent arrives, and only the answer to it gets lost.
 *
 * On your server, call `openTimes`, `freeTimes` and `sumsOf` again with what you know there. A page can be changed by whoever
 * looks at it, so neither its prices nor its tables may be believed.
 */

/** True for as long as this is no server. The pages say so then. */
export const isPretend = true;

export interface Guest {
  name: string;
  email: string;
  phone: string;
}

export interface Booking extends Guest {
  code: string;
  /** Of the request that made it. Sent again after a lost answer, it has the same. */
  id: string;
  people: number;
  start: string;
  table: number;
  note: string;
  /** How often it was moved, so that a calendar takes the newer file for the newer one. */
  moves: number;
  cancelled: boolean;
}

export interface Order extends Guest {
  code: string;
  /** Of the request that made it. Sent again after a lost answer, it has the same. */
  id: string;
  lines: Line[];
  way: Way;
  /** Where to, if we bring it. */
  street: string;
  postcode: string;
  /** Per cent. */
  tip: number;
  /** When it was ordered, and when it is ready or at the door. */
  placed: string;
  at: string;
  sums: Sums;
}

const BOOKINGS = "restaurant-bookings";
const ORDERS = "restaurant-orders";

/** What this browser holds. Somebody may have switched that off, and then it is forgotten with the page. */
const memory = new Map<string, string>();
function read<T>(key: string): T[] {
  let text = memory.get(key);
  try {
    text = localStorage.getItem(key) ?? text;
  } catch {}
  try {
    const found: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(found) ? found : [];
  } catch {
    return [];
  }
}
function write<T>(key: string, all: readonly T[]): void {
  const text = JSON.stringify(all.slice(-40));
  memory.set(key, text);
  try {
    localStorage.setItem(key, text);
  } catch {}
}

async function answer(email = "", signal?: AbortSignal): Promise<void> {
  await new Promise((done) => setTimeout(done, email === "slow@example.com" ? 5000 : 450));
  signal?.throwIfAborted();
  if (email === "offline@example.com") throw new Error("No server is there.");
}

/** What was sent has arrived by now, and whoever sent it doesn't hear of that. */
function loseAnswer(email: string): void {
  if (email === "lost@example.com") throw new Error("The answer got lost.");
}

/** Letters and figures that nobody takes for others. */
function newCode(): string {
  const signs = "ACDEFGHJKLMNPQRTUVWXY34679";
  const drawn = crypto.getRandomValues(new Uint32Array(6));
  return Array.from(drawn, (each) => signs[each % signs.length]).join("");
}

/** The guests of a day who don't exist, the same ones each time. Saturdays are often full. */
function others(day: PlainDate): Sitting[] {
  let state = [...day].reduce((sum, sign) => (sum * 31 + sign.charCodeAt(0)) >>> 0, 7);
  const dice = () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 2 ** 32;
  };
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  const crowd =
    weekday === 6 && dice() < 0.6 ? 1 : ([0.72, 0, 0, 0.5, 0.6, 0.8, 0.86][weekday] ?? 0);
  const begins = ["12:00", "14:00", "17:30", "19:30", "21:30"].map((from) =>
    new Date(toInstant(`${day}T${from}`, hours.timeZone)).getTime(),
  );
  return chairsOf.flatMap((_, table) =>
    begins.flatMap((from) => {
      const late = crowd < 1 && dice() < 0.4 ? 30 : 0;
      if (dice() >= crowd) return [];
      const start = from + late * 60_000;
      return [{ table, start, end: start + tables.stay * 60_000 }];
    }),
  );
}

const sittingsOn = (day: PlainDate, except?: string): Sitting[] => [
  ...others(day),
  ...read<Booking>(BOOKINGS)
    .filter(({ code, cancelled }) => !cancelled && code !== except)
    .map(({ table, start }) => ({
      table,
      start,
      end: new Date(start).getTime() + tables.stay * 60_000,
    })),
];

/**
 * The free times by day. A day that is full has none, and one on which nobody can book isn't in it: the house is
 * closed, or an evening takes every table. `except` is a booking that is to be moved.
 */
export async function findTables(
  people: number,
  except?: string,
  signal?: AbortSignal,
): Promise<Record<PlainDate, FreeTime[]>> {
  await answer("", signal);
  const now = Date.now();
  const today = dayOf(now);
  const open = openTimes(today, addDays(today, tables.ahead), now);
  return Object.fromEntries(
    Object.entries(open).map(([day, times]) => [
      day,
      freeTimes(times, people, sittingsOn(day, except)),
    ]),
  );
}

export type BookingRequest = Pick<Booking, "id" | "people" | "start" | "note" | keyof Guest>;

/**
 * Takes a table, or moves a booking to another time. `null` when somebody else was quicker. A request that is here
 * already is sent again because its answer was lost: it moves the table that it has, and takes no second one.
 */
export async function bookTable(request: BookingRequest, code?: string): Promise<Booking | null> {
  await answer(request.email);
  const all = read<Booking>(BOOKINGS);
  const before = all.find((each) => (code ? each.code === code : each.id === request.id));
  const day = dayOf(request.start);
  const wanted = new Date(request.start).getTime();
  const open = openTimes(day, day, Date.now())[day] ?? [];
  const free = freeTimes(open, request.people, sittingsOn(day, before?.code)).find(
    ({ start }) => new Date(start).getTime() === wanted,
  );
  if (!free) return null;
  const booking: Booking = {
    ...request,
    code: code ?? before?.code ?? newCode(),
    table: free.table,
    moves: before ? before.moves + 1 : 0,
    cancelled: false,
  };
  write(BOOKINGS, [...all.filter((each) => each !== before), booking]);
  if (!before) loseAnswer(request.email);
  return booking;
}

/** `null` when there is none with this code. If nothing answers, throw: the page then offers to try again. */
export async function findBooking(code: string, signal?: AbortSignal): Promise<Booking | null> {
  const booking = read<Booking>(BOOKINGS).find((each) => each.code === code) ?? null;
  await answer(booking?.email, signal);
  return booking;
}

/** Gives a table back. */
export async function cancelBooking(code: string): Promise<void> {
  const all = read<Booking>(BOOKINGS);
  await answer(all.find((each) => each.code === code)?.email);
  write(
    BOOKINGS,
    all.map((each) => (each.code === code ? { ...each, cancelled: true } : each)),
  );
}

export type OrderRequest = Omit<Order, "code" | "placed" | "sums" | "at"> & {
  /** `null`: as soon as it can be. */
  at: string | null;
};

/**
 * Takes an order. What is wrong with it is a sentence for whoever sent it. An order that is here already is sent
 * again because its answer was lost: it is given back as the kitchen has it, and not cooked twice.
 */
export async function placeOrder(
  request: OrderRequest,
): Promise<{ order: Order } | { error: string; field?: "at" | "postcode" }> {
  await answer(request.email);
  const known = read<Order>(ORDERS).find(({ id }) => id === request.id);
  if (known) return { order: known };
  const now = Date.now();
  const { first, later } = timesFor(request.way, now);
  if (!first) return { error: "The kitchen is closed for the next days.", field: "at" };
  if (request.at && !later.includes(request.at)) {
    return { error: "That time has just gone. Choose another one.", field: "at" };
  }
  if (request.way === "bring" && !drivesTo(request.postcode)) {
    return {
      error: `We drive to ${kitchen.delivery.postcodes.join(" and ")} only. You can fetch it, though.`,
      field: "postcode",
    };
  }
  const sums = sumsOf(request.lines, request.way, request.tip);
  if (Number(sums.missing) > 0) {
    return { error: `We drive from ${priceOf(kitchen.delivery.least)} on.` };
  }
  const order: Order = {
    ...request,
    code: newCode(),
    placed: new Date(now).toISOString(),
    at: request.at ?? first,
    sums,
  };
  write(ORDERS, [...read<Order>(ORDERS), order]);
  loseAnswer(request.email);
  return { order };
}

/** The same for an order. */
export async function findOrder(code: string, signal?: AbortSignal): Promise<Order | null> {
  const order = read<Order>(ORDERS).find((each) => each.code === code) ?? null;
  await answer(order?.email, signal);
  return order;
}
