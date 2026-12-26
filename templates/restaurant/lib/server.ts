import {
  addDays,
  formatMoney,
  type InstantLike,
  type PlainDate,
  sumMoney,
  toInstant,
  toWallTime,
} from "glowyx-ui";
import { hours, kitchen, money, tables } from "@/content/house";
import { drivesTo, type Line, type Sums, sumsOf, timesFor, type Way } from "./orders";
import { chairsOf, dayOf, type FreeTime, freeTimes, type Sitting } from "./tables";

/**
 * Stands in for your server. Put a request into each of the functions below, and take out the rest. `addressOf`
 * is in content/site.ts, and adds the path that the site stands below:
 *
 *   const answer = await fetch(addressOf("/api/tables?people=2"), { signal });
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *   return await answer.json();
 *
 * Until then every booking and every order stays in this browser, and nobody hears of it. Two addresses show
 * what else can happen: slow@example.com waits for five seconds, and offline@example.com gets no answer.
 *
 * On your server, call `freeTimes` and `sumsOf` again with what you know there. A page can be changed by whoever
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
  people: number;
  start: string;
  table: number;
  note: string;
  cancelled: boolean;
}

export interface Order extends Guest {
  code: string;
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
  return chairsOf.flatMap((_, table) =>
    ["12:00", "14:00", "17:30", "19:30", "21:30"].flatMap((from) => {
      const late = crowd < 1 && dice() < 0.4 ? 30 : 0;
      if (dice() >= crowd) return [];
      const start = new Date(toInstant(`${day}T${from}`, hours.timeZone)).getTime() + late * 60_000;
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

const timesOn = (day: PlainDate, people: number, now: InstantLike, except?: string) =>
  freeTimes(day, people, sittingsOn(day, except), now);

/** The free times of every day that can be booked. `except` is a booking that is to be moved. */
export async function findTables(
  people: number,
  except?: string,
  signal?: AbortSignal,
): Promise<Record<PlainDate, FreeTime[]>> {
  await answer("", signal);
  const now = Date.now();
  const today = dayOf(now);
  return Object.fromEntries(
    Array.from({ length: tables.ahead + 1 }, (_, i) => addDays(today, i)).map((day) => [
      day,
      timesOn(day, people, now, except),
    ]),
  );
}

export type BookingRequest = Pick<Booking, "people" | "start" | "note" | keyof Guest>;

/** Takes a table, or moves a booking to another time. `null` when somebody else was quicker. */
export async function bookTable(request: BookingRequest, code?: string): Promise<Booking | null> {
  await answer(request.email);
  const day = dayOf(request.start);
  const wanted = new Date(request.start).getTime();
  const free = timesOn(day, request.people, Date.now(), code).find(
    ({ start }) => new Date(start).getTime() === wanted,
  );
  if (!free) return null;
  const booking = { ...request, code: code ?? newCode(), table: free.table, cancelled: false };
  write(BOOKINGS, [...read<Booking>(BOOKINGS).filter((each) => each.code !== code), booking]);
  return booking;
}

export async function findBooking(code: string, signal?: AbortSignal): Promise<Booking | null> {
  await answer("", signal);
  return read<Booking>(BOOKINGS).find((each) => each.code === code) ?? null;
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

/** Takes an order. What is wrong with it is a sentence for whoever sent it. */
export async function placeOrder(
  request: OrderRequest,
): Promise<{ order: Order } | { error: string; field?: "at" | "postcode" }> {
  await answer(request.email);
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
    const least = formatMoney(sumMoney([kitchen.delivery.least], money.currency), {
      ...money,
      trimZeros: true,
    });
    return { error: `We drive from ${least} on.` };
  }
  const order: Order = {
    ...request,
    code: newCode(),
    placed: new Date(now).toISOString(),
    at: request.at ?? first,
    sums,
  };
  write(ORDERS, [...read<Order>(ORDERS), order]);
  return { order };
}

export async function findOrder(code: string, signal?: AbortSignal): Promise<Order | null> {
  await answer("", signal);
  return read<Order>(ORDERS).find((each) => each.code === code) ?? null;
}

/** The clock of the house, as "19:42". */
export const clockOf = (moment: InstantLike) => toWallTime(moment, hours.timeZone).slice(11, 16);
