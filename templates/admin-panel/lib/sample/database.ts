import { addDays } from "glowyx-ui";
import { people } from "../pretend";
import { hash } from "../seeded-random";
import type { Change, Customer, Order, Product, Settings } from "../types";
import { sampleCustomers } from "./customers";
import { sampleOrders } from "./orders";
import { sampleProducts } from "./products";

/**
 * What a server's database would be: made anew by the same rule whenever the page is loaded, with what was
 * changed since laid over it. The changes stand in the browser's `sessionStorage` and go with the tab.
 */
export interface Database {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  settings: Settings;
  entries: Entry[];
}

type Table = "orders" | "products" | "customers" | "settings";

/** One record as it was and as it is. `null` before means that it is new. */
export interface Part {
  table: Table;
  id: string;
  before: object | null;
  after: object;
}

export interface Entry extends Omit<Change, "canUndo" | "count"> {
  parts: Part[];
}

interface Kept {
  /** The moment from which the sample is counted back, so that a page loaded anew shows the same. */
  from: number;
  entries: Entry[];
}

const KEY = "sample-changes";

const settings: Settings = { goOn: true, letters: true, rows: 50, low: 20 };

let made: Database | undefined;
let from = 0;

function read(): Kept {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Kept | null;
    if (kept && typeof kept.from === "number" && Array.isArray(kept.entries)) return kept;
  } catch {
    // Nothing there, or nothing that can be read: it begins anew.
  }
  return { from: Date.now(), entries: [] };
}

export function keep() {
  if (!made) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ from, entries: made.entries } satisfies Kept));
  } catch {
    // Full or switched off: the changes then last until the page is loaded again.
  }
}

/** Puts one side of a part into its table. */
export function lay(
  database: Database,
  { table, id, before, after }: Part,
  side: "before" | "after",
) {
  if (table === "settings") {
    database.settings = { ...database.settings, ...(side === "before" ? before : after) };
    return;
  }
  const rows = database[table] as { id?: string; sku?: string }[];
  const at = rows.findIndex((row) => (row.id ?? row.sku) === id);
  if (before === null) {
    if (side === "before") rows.splice(at, at < 0 ? 0 : 1);
    else if (at < 0) rows.unshift(after);
    return;
  }
  if (at >= 0) rows[at] = { ...rows[at], ...(side === "before" ? before : after) };
}

/** Lays many parts at once: a change of every order would otherwise look each one up in the whole list. */
export function layAll(database: Database, parts: readonly Part[], side: "before" | "after") {
  const orders = new Map(
    parts.flatMap((part) => (part.table === "orders" ? [[part.id, part] as const] : [])),
  );
  if (orders.size > 0) {
    database.orders = database.orders.map((order) => {
      const part = orders.get(order.id);
      return part ? { ...order, ...(side === "before" ? part.before : part.after) } : order;
    });
  }
  for (const part of parts) if (part.table !== "orders") lay(database, part, side);
}

export function database(): Database {
  if (made) return made;
  const kept = read();
  from = kept.from;
  const products = sampleProducts();
  const customers = sampleCustomers();
  made = {
    products,
    customers,
    orders: sampleOrders(from, products, customers),
    settings: { ...settings },
    entries: kept.entries,
  };
  for (const { undone, parts } of [...kept.entries].reverse())
    if (!undone) layAll(made, parts, "after");
  keep();
  return made;
}

/** Everything as it was at the beginning. */
export function startAnew() {
  made = undefined;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Then there was nothing to forget.
  }
}

/** A house that has only just begun: for the empty pages. */
export const emptyDatabase = (): Database => ({
  orders: [],
  products: [],
  customers: [],
  settings: database().settings,
  entries: [],
});

/** What has happened to an order before this visit, by rule: the newest last. */
export function pastOf({ id, placed, left, state }: Order): Omit<Change, "canUndo" | "count">[] {
  const number = Number(id);
  const packer = people.packing.name;
  const entry = (at: number, by: string, did: string) => ({
    id: `${id}-${did}`,
    at,
    by,
    did,
    to: { label: id },
    fields: [],
    undone: false,
  });
  const past = [entry(placed, "", "came in")];
  const clock = (day: string, hour: number, salt: number) =>
    new Date(`${day}T00:00`).getTime() + (hour + hash(number, salt) * 2) * 3_600_000;
  const until = (moment: number) => Math.min(Math.max(moment, placed + 1_200_000), from);
  if (left) {
    past.push(entry(until(clock(left, 9, 81)), packer, "packed"));
    past.push(entry(until(clock(left, 15, 82)), packer, "sent"));
  }
  if (left && (state === "delivered" || state === "returned")) {
    const arrived = addDays(left, 1 + Math.floor(hash(number, 63) * 3));
    past.push(entry(clock(arrived, 10, 83), "", "was delivered"));
    if (state === "returned") past.push(entry(clock(addDays(arrived, 5), 11, 84), "", "came back"));
  }
  const soon = until(placed + hash(number, 85) * 5_400_000);
  if (state === "packed") past.push(entry(soon, packer, "packed"));
  if (state === "held") past.push(entry(soon, people.owner.name, "put on hold"));
  if (state === "cancelled") past.push(entry(soon, people.owner.name, "cancelled"));
  return past;
}
