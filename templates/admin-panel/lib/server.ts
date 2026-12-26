import {
  addDays,
  type DataTableState,
  facetCounts,
  filterRows,
  searchRows,
  sortRows,
  type TableView,
} from "glowyx-ui";
import { customerHref, orderHref, pages } from "@/content/site";
import { dayOf, daysFrom, mondayOf, today } from "./days";
import { counts, placedIn, sumUp } from "./figures";
import { holdReasons, isHere, orderColumns, states } from "./orders";
import { people, pretending } from "./pretend";
import { productColumns } from "./products";
import { may, NotAllowed, type Right } from "./rights";
import type { Database, Entry, Part } from "./sample/database";
import type {
  Change,
  Customer,
  CustomerRow,
  Day,
  Figures,
  HoldReason,
  Order,
  OrderState,
  Person,
  Product,
  ProductRow,
  Settings,
} from "./types";

/*
 * Everything that the panel asks for and changes. The pages know these functions and nothing behind them,
 * so this is the one file to change for a server of your own: keep the names and what they give back, and
 * put a request in place of each `ask`. What stands in lib/sample/ and lib/pretend.ts then goes.
 *
 *   export const getOrder = (id: string, signal?: AbortSignal) =>
 *     fetch(addressOf(`/api/orders/${id}`), { signal }).then((answer) => read<OrderDetail>(answer));
 */

/** What a server says of its own accord, for people to read. */
export class ServerError extends Error {}

/** It comes with the first question, and no page has to carry it. */
let sample: typeof import("./sample/database");

/** Waits as a server would, asks who is there, and answers from the sample. */
async function ask<T>(
  right: Right | null,
  signal: AbortSignal | undefined,
  answer: (data: Database) => T,
): Promise<T> {
  const { slow, answers, role } = pretending();
  await new Promise((done) => setTimeout(done, slow ? 2500 : 120));
  sample ??= await import("./sample/database");
  signal?.throwIfAborted();
  if (answers === "fails") {
    throw new ServerError("The server didn't answer.");
  }
  if (right && !may(role, right)) throw new NotAllowed(right);
  return answer(answers === "nothing" ? sample.emptyDatabase() : sample.database());
}

const me = (): Person => people[pretending().role];

// ---- Orders.

/** What a list of orders is asked for. All of it stands in the address. */
export type OrderQuery = Pick<DataTableState, "search" | "filters" | "sort">;

export interface OrderPage {
  rows: readonly Order[];
  /** How many match, on all pages, and what they come to together. */
  count: number;
  sales: number;
  /** How many there would be for each choice of a filter. */
  counts: Record<string, Record<string, number>>;
}

function matching({ orders }: Database, { search, filters, sort }: OrderQuery): Order[] {
  const found = filterRows(searchRows(orders, orderColumns, search), orderColumns, filters);
  return [...sortRows(found, orderColumns, sort)];
}

export const findOrders = (
  query: OrderQuery & Pick<DataTableState, "page" | "pageSize">,
  signal?: AbortSignal,
): Promise<OrderPage> =>
  ask("orders", signal, (data) => {
    const found = matching(data, query);
    const size = query.pageSize === "all" ? found.length : query.pageSize;
    const last = Math.max(1, Math.ceil(found.length / size));
    const page = Math.min(query.page, last);
    const count = (column: string) =>
      Object.fromEntries(facetCounts(data.orders, orderColumns, query, column));
    return {
      rows: found.slice((page - 1) * size, page * size),
      count: found.length,
      sales: sumUp(found).sales,
      counts: { state: count("state"), due: count("due") },
    };
  });

/** The numbers of all orders of a list, in its order: what is worked through. */
export const findOrderIds = (query: OrderQuery, signal?: AbortSignal): Promise<string[]> =>
  ask("orders", signal, (data) => matching(data, query).map(({ id }) => id));

/** All of them, for a file. */
export const allOrders = (query: OrderQuery, signal?: AbortSignal): Promise<Order[]> =>
  ask("orders", signal, (data) => matching(data, query));

export interface OrderDetail {
  order: Order;
  customer: Customer | null;
  /** The newest first. */
  history: Change[];
}

const shown = ({ parts, ...entry }: Entry): Change => ({
  ...entry,
  count: parts.length,
  canUndo: !entry.undone,
});

/** `null` for an order that isn't there, or not any more. */
export const getOrder = (id: string, signal?: AbortSignal): Promise<OrderDetail | null> =>
  ask("orders", signal, ({ orders, customers, entries }) => {
    const order = orders.find((each) => each.id === id);
    if (!order) return null;
    const own = entries.filter(({ parts }) =>
      parts.some((part) => part.table === "orders" && part.id === id),
    );
    // What it was before anybody changed it here tells what happened earlier.
    const first = own
      .flatMap(({ parts, undone }) => (undone ? [] : parts))
      .filter((part) => part.table === "orders" && part.id === id)
      .at(-1);
    const original = Object.assign({}, order, first?.before);
    const past = sample.pastOf(original).map((entry) => ({ ...entry, count: 1, canUndo: false }));
    return {
      order,
      customer: customers.find((each) => each.id === order.customerId) ?? null,
      history: [...own.map(shown), ...past.reverse()],
    };
  });

/** Some orders by their numbers, or all that a list finds. */
export type OrderTarget = { ids: readonly string[] } | { query: OrderQuery };

/** What came of a change: what can be taken back, and how many records had to stay as they were. */
export interface Done {
  change: Change | null;
  left: number;
}

function write(
  data: Database,
  entry: Pick<Entry, "did" | "to"> & Partial<Pick<Entry, "fields">>,
  parts: Part[],
): Change {
  const whole: Entry = {
    fields: [],
    ...entry,
    id: `change-${Date.now().toString(36)}-${data.entries.length}`,
    at: Date.now(),
    by: me().name,
    undone: false,
    parts,
  };
  sample.layAll(data, parts, "after");
  data.entries.unshift(whole);
  sample.keep();
  return shown(whole);
}

function changeOrders(
  data: Database,
  target: OrderTarget,
  did: string,
  change: (order: Order) => Partial<Order> | null,
  fields: Entry["fields"] = [],
): Done {
  const wanted = "ids" in target ? new Set(target.ids) : null;
  const orders = wanted
    ? data.orders.filter(({ id }) => wanted.has(id))
    : matching(data, (target as { query: OrderQuery }).query);
  const parts = orders.flatMap((order): Part[] => {
    const after = change(order);
    if (!after) return [];
    const before = Object.fromEntries(
      Object.keys(after).map((name) => [name, order[name as keyof Order]]),
    );
    return [{ table: "orders", id: order.id, before, after }];
  });
  const [first] = parts;
  if (!first) return { change: null, left: orders.length };
  const to =
    parts.length === 1
      ? { label: first.id, href: orderHref(first.id) }
      : { label: `${parts.length} orders`, href: pages.orders.href };
  return { change: write(data, { did, to, fields }, parts), left: orders.length - parts.length };
}

/** Does the step that is due: each order goes to the state after its own. One that has none stays. */
export const stepOrders = (target: OrderTarget, only?: OrderState): Promise<Done> =>
  ask("orders:change", undefined, (data) => {
    const seen = new Set<string>();
    const done = changeOrders(data, target, "", ({ state }) => {
      const { step } = states[state];
      if (!step || (only && state !== only)) return null;
      seen.add(step.done);
      return { state: step.to, hold: null, ...(step.to === "sent" && { left: today() }) };
    });
    const [entry] = data.entries;
    if (!done.change || !entry) return done;
    // Several states at once have no word in common.
    const did = seen.size === 1 ? ([...seen][0] ?? "") : "took one step further";
    entry.did = did;
    sample.keep();
    return { ...done, change: { ...done.change, did } };
  });

/** Puts orders on hold that are still here. */
export const holdOrders = (target: OrderTarget, reason: HoldReason): Promise<Done> =>
  ask("orders:change", undefined, (data) =>
    changeOrders(
      data,
      target,
      "put on hold",
      (order) => (isHere(order) && order.hold !== reason ? { state: "held", hold: reason } : null),
      [{ field: "Reason", from: "", to: holdReasons[reason] }],
    ),
  );

/** Cancels orders that haven't left yet. */
export const cancelOrders = (target: OrderTarget): Promise<Done> =>
  ask("orders:change", undefined, (data) =>
    changeOrders(data, target, "cancelled", (order) =>
      isHere(order) ? { state: "cancelled", hold: null } : null,
    ),
  );

export const saveOrder = (
  id: string,
  values: Pick<Order, "address" | "note" | "due">,
): Promise<Done> =>
  ask("orders:change", undefined, (data) => {
    const order = data.orders.find((each) => each.id === id);
    if (!order) throw new ServerError("This order isn't there any more.");
    const names = { address: "Address", note: "Note", due: "Has to leave" } as const;
    const fields = (Object.keys(names) as (keyof typeof names)[])
      .filter((name) => values[name] !== order[name])
      .map((name) => ({ field: names[name], from: order[name], to: values[name] }));
    if (fields.length === 0) return { change: null, left: 0 };
    return changeOrders(data, { ids: [id] }, "changed", () => ({ ...values }), fields);
  });

// ---- The first page.

export interface Pile {
  id: string;
  count: number;
  /** The day by which the first of them has to leave. */
  first: Day | null;
}

/** How much waits in each view of the orders. */
export const getPiles = (views: readonly TableView[], signal?: AbortSignal): Promise<Pile[]> =>
  ask("orders", signal, (data) =>
    views.map(({ id, state }) => {
      const found = matching(data, {
        search: state.search ?? "",
        filters: state.filters ?? [],
        sort: [],
      });
      let first: Day | null = null;
      for (const order of found)
        if (isHere(order) && (!first || order.due < first)) first = order.due;
      return { id, count: found.length, first };
    }),
  );

export type Compared = "before" | "usual";

export interface Overview {
  start: Day;
  end: Day;
  now: Figures;
  /** The same for the days before, or for an average stretch of as many days. */
  earlier: Figures;
  /** How many earlier stretches `usual` is the average of. */
  stretches: number;
  /** One for each day, or for each week of a long time. Sales in cents. */
  trend: { day: Day; sales: number; earlier: number }[];
}

function averageOf(all: readonly Figures[]): Figures {
  const sum = (name: "orders" | "sales" | "pieces") =>
    all.reduce((total, each) => total + each[name], 0) / all.length;
  const shares = all.flatMap(({ onTime }) => (onTime === null ? [] : [onTime]));
  const orders = sum("orders");
  return {
    orders,
    sales: sum("sales"),
    pieces: sum("pieces"),
    average: orders > 0 ? sum("sales") / orders : null,
    onTime: shares.length > 0 ? shares.reduce((a, b) => a + b, 0) / shares.length : null,
  };
}

/** The last `days` whole days: today isn't over, and would make every figure fall. */
export const getOverview = (
  days: number,
  compared: Compared,
  signal?: AbortSignal,
): Promise<Overview> =>
  ask("report", signal, ({ orders }) => {
    const end = addDays(today(), -1);
    const start = addDays(end, 1 - days);
    const oldest = orders.at(-1)?.placed;
    const whole = oldest === undefined ? 0 : daysFrom(dayOf(oldest), end).length;
    const possible = Math.max(1, Math.floor(whole / days) - 1);
    const stretches = compared === "before" ? 1 : Math.min(8, possible);
    const earlier = Array.from({ length: stretches }, (_, at) =>
      placedIn(orders, addDays(start, -days * (at + 1)), addDays(end, -days * (at + 1))),
    );

    // By the day, or by seven days where there would be too many.
    const width = days > 31 ? 7 : 1;
    const places = Math.ceil(days / width);
    const salesOf = (list: readonly Order[], first: Day) => {
      const sales = new Array<number>(places).fill(0);
      const zero = new Date(`${first}T00:00`).getTime();
      for (const order of list) {
        if (!counts(order)) continue;
        // Half an hour more or less at each end of summer time makes no other day.
        const day = Math.floor((order.placed - zero + 3_600_000) / 86_400_000);
        const place = Math.min(places - 1, Math.floor(day / width));
        sales[place] = (sales[place] ?? 0) + order.total;
      }
      return sales;
    };
    const list = placedIn(orders, start, end);
    const now = salesOf(list, start);
    const before = earlier.map((each, at) => salesOf(each, addDays(start, -days * (at + 1))));
    return {
      start,
      end,
      now: sumUp(list),
      earlier: averageOf(earlier.map(sumUp)),
      stretches,
      trend: now.map((sales, at) => ({
        day: addDays(start, at * width),
        sales,
        earlier: before.reduce((sum, each) => sum + (each[at] ?? 0), 0) / before.length,
      })),
    };
  });

// ---- Customers.

export const findCustomers = (signal?: AbortSignal): Promise<CustomerRow[]> =>
  ask("customers", signal, ({ customers, orders }) => {
    const rows = new Map<string, CustomerRow>(
      customers.map((each) => [each.id, { ...each, orders: 0, sales: 0, lastOrder: null }]),
    );
    for (const order of orders) {
      const row = rows.get(order.customerId);
      if (!row || !counts(order)) continue;
      row.orders++;
      row.sales += order.total;
      row.lastOrder = Math.max(row.lastOrder ?? 0, order.placed);
    }
    return [...rows.values()];
  });

export interface CustomerDetail {
  customer: Customer;
  figures: Figures;
  /** The newest of its orders. */
  orders: Order[];
}

export const getCustomer = (id: string, signal?: AbortSignal): Promise<CustomerDetail | null> =>
  ask("customers", signal, ({ customers, orders }) => {
    const customer = customers.find((each) => each.id === id);
    if (!customer) return null;
    const own = orders.filter(({ customerId }) => customerId === id);
    return { customer, figures: sumUp(own), orders: own.slice(0, 8) };
  });

export const saveCustomerNote = (id: string, note: string): Promise<Done> =>
  ask("customers:change", undefined, (data) => {
    const customer = data.customers.find((each) => each.id === id);
    if (!customer) throw new ServerError("This customer isn't there any more.");
    if (customer.note === note) return { change: null, left: 0 };
    const change = write(
      data,
      {
        did: "changed the note of",
        to: { label: customer.name, href: customerHref(id) },
        fields: [{ field: "Note", from: customer.note, to: note }],
      },
      [{ table: "customers", id, before: { note: customer.note }, after: { note } }],
    );
    return { change, left: 0 };
  });

// ---- Products.

export type ProductQuery = OrderQuery;

const withSold = ({ products, orders }: Database): ProductRow[] => {
  const sold = new Map<string, number>();
  const end = today();
  for (const order of placedIn(orders, addDays(end, -29), end)) {
    if (!counts(order)) continue;
    for (const { sku, quantity } of order.lines) sold.set(sku, (sold.get(sku) ?? 0) + quantity);
  }
  return products.map((product) => ({ ...product, sold: sold.get(product.sku) ?? 0 }));
};

export const findProducts = (
  { search, filters, sort }: ProductQuery,
  signal?: AbortSignal,
): Promise<{ rows: ProductRow[]; counts: Record<string, Record<string, number>> }> =>
  ask("products", signal, (data) => {
    const all = withSold(data);
    const found = filterRows(searchRows(all, productColumns, search), productColumns, filters);
    const count = (column: string) =>
      Object.fromEntries(facetCounts(all, productColumns, { search, filters }, column));
    return {
      rows: [...sortRows(found, productColumns, sort)],
      counts: { group: count("group"), stock: count("stock") },
    };
  });

/** What is on the shelf after somebody has counted. */
export const setStock = (sku: string, stock: number): Promise<Done> =>
  ask("products:change", undefined, (data) => {
    const product = data.products.find((each) => each.sku === sku);
    if (!product) throw new ServerError("This product isn't there any more.");
    if (product.stock === stock) return { change: null, left: 0 };
    const change = write(
      data,
      {
        did: "changed the stock of",
        to: { label: product.name, href: `${pages.products.href}?q=${encodeURIComponent(sku)}` },
        fields: [{ field: "Stock", from: String(product.stock), to: String(stock) }],
      },
      [{ table: "products", id: sku, before: { stock: product.stock }, after: { stock } }],
    );
    return { change, left: 0 };
  });

/** Whether a number is free. The form asks while people type. */
export const isFree = (sku: string, signal?: AbortSignal): Promise<boolean> =>
  ask("products", signal, ({ products }) => !products.some((each) => each.sku === sku));

export const createProduct = (product: Product): Promise<Done> =>
  ask("products:change", undefined, (data) => {
    if (data.products.some(({ sku }) => sku === product.sku)) {
      throw new ServerError(`${product.sku} is the number of another product.`);
    }
    const href = `${pages.products.href}?q=${encodeURIComponent(product.sku)}`;
    const change = write(data, { did: "added", to: { label: product.name, href } }, [
      { table: "products", id: product.sku, before: null, after: product },
    ]);
    return { change, left: 0 };
  });

// ---- The report.

export type Grouping = "month" | "week" | "kind" | "customer" | "group";

export interface ReportRow {
  id: string;
  label: string;
  /** The first day of a month or a week. */
  day?: Day;
  orders: number;
  /** In cents. */
  sales: number;
  pieces: number;
}

export interface Report {
  start: Day | null;
  end: Day;
  rows: ReportRow[];
  total: Figures;
}

/** The last `days` whole days, as on the first page, or everything until now. */
export const getReport = (
  grouping: Grouping,
  days: number | null,
  signal?: AbortSignal,
): Promise<Report> =>
  ask("report", signal, ({ orders, customers, products }) => {
    const end = days ? addDays(today(), -1) : today();
    const oldest = orders.at(-1)?.placed;
    const start = days ? addDays(end, 1 - days) : oldest === undefined ? null : dayOf(oldest);
    const list = (start ? placedIn(orders, start, end) : []).filter(counts);
    const rows = new Map<string, ReportRow>();
    const add = (row: Pick<ReportRow, "id" | "label" | "day">, sales: number, pieces: number) => {
      const last = rows.get(row.id) ?? { ...row, orders: 0, sales: 0, pieces: 0 };
      rows.set(row.id, {
        ...last,
        orders: last.orders + 1,
        sales: last.sales + sales,
        pieces: last.pieces + pieces,
      });
    };

    const kinds = new Map(customers.map(({ id, kind }) => [id, kind]));
    const groups = new Map(products.map(({ sku, group }) => [sku, group]));
    for (const order of list) {
      const day = dayOf(order.placed);
      if (grouping === "month") {
        const month = `${day.slice(0, 7)}-01`;
        add({ id: month, label: month, day: month }, order.total, order.pieces);
      } else if (grouping === "week") {
        const week = mondayOf(day);
        add({ id: week, label: week, day: week }, order.total, order.pieces);
      } else if (grouping === "kind") {
        const kind = kinds.get(order.customerId) ?? "Others";
        add({ id: kind, label: kind }, order.total, order.pieces);
      } else if (grouping === "customer") {
        add({ id: order.customerId, label: order.customer }, order.total, order.pieces);
      } else {
        const sums = new Map<string, [sales: number, pieces: number]>();
        for (const { sku, quantity, price } of order.lines) {
          const group = groups.get(sku) ?? "Others";
          const [sales, pieces] = sums.get(group) ?? [0, 0];
          sums.set(group, [sales + quantity * price, pieces + quantity]);
        }
        for (const [group, [sales, pieces]] of sums)
          add({ id: group, label: group }, sales, pieces);
        if (order.delivery > 0) add({ id: "delivery", label: "Delivery" }, order.delivery, 0);
      }
    }
    const byTime = grouping === "month" || grouping === "week";
    return {
      start,
      end,
      rows: [...rows.values()].sort((a, b) =>
        byTime ? (a.id < b.id ? 1 : -1) : b.sales - a.sales,
      ),
      total: sumUp(list),
    };
  });

// ---- Changes and settings.

/** What has been changed lately, the newest first: here, and by others before. */
export const getChanges = (signal?: AbortSignal): Promise<Change[]> =>
  ask("changes", signal, ({ entries, orders }) => {
    const touched = new Set(entries.flatMap(({ parts }) => parts.map(({ id }) => id)));
    const earlier = orders
      .slice(0, 90)
      .filter(({ id }) => !touched.has(id))
      .flatMap((order) => sample.pastOf(order))
      .filter(({ by }) => by)
      .map((entry) => ({
        ...entry,
        to: { label: entry.to.label, href: orderHref(entry.to.label) },
        count: 1,
        canUndo: false,
      }));
    return [...entries.map(shown), ...earlier.sort((a, b) => b.at - a.at)];
  });

/** Takes a change back, unless somebody has changed the same since. */
export const undoChange = (id: string): Promise<void> =>
  ask(null, undefined, (data) => {
    const entry = data.entries.find((each) => each.id === id);
    if (!entry || entry.undone) throw new ServerError("This was taken back already.");
    const later = data.entries
      .slice(0, data.entries.indexOf(entry))
      .filter(({ undone }) => !undone);
    const names = (part: Part) =>
      Object.keys(part.before ?? part.after).map((name) => `${part.id} ${name}`);
    const own = new Set(entry.parts.flatMap(names));
    if (
      later.some(({ parts }) => parts.some((part) => names(part).some((name) => own.has(name))))
    ) {
      throw new ServerError("It was changed again since. Take the later change back first.");
    }
    sample.layAll(data, entry.parts, "before");
    entry.undone = true;
    sample.keep();
  });

export const getSettings = (signal?: AbortSignal): Promise<Settings> =>
  ask(null, signal, ({ settings }) => settings);

export const saveSettings = (settings: Settings): Promise<Done> =>
  ask("settings", undefined, (data) => {
    const before = data.settings;
    const names = Object.keys(settings) as (keyof Settings)[];
    const changed = names.filter((name) => settings[name] !== before[name]);
    if (changed.length === 0) return { change: null, left: 0 };
    const said: Readonly<Record<keyof Settings, string>> = {
      goOn: "Go on by itself",
      letters: "Letters as shortcuts",
      rows: "Rows of a list",
      low: "Low from",
    };
    const text = (value: Settings[keyof Settings]) =>
      typeof value === "boolean" ? (value ? "On" : "Off") : String(value);
    const pick = (from: Settings) => Object.fromEntries(changed.map((name) => [name, from[name]]));
    const change = write(
      data,
      {
        did: "changed",
        to: { label: "the settings", href: pages.settings.href },
        fields: changed.map((name) => ({
          field: said[name],
          from: text(before[name]),
          to: text(settings[name]),
        })),
      },
      [{ table: "settings", id: "all", before: pick(before), after: pick(settings) }],
    );
    return { change, left: 0 };
  });

/** Who is signed in. */
export const getMe = (signal?: AbortSignal): Promise<Person> => ask(null, signal, me);

/** What the search over everything finds. */
export interface Found {
  orders: Order[];
  customers: Customer[];
  products: Product[];
}

export const searchAll = (text: string, signal?: AbortSignal): Promise<Found> =>
  ask(null, signal, (data) => {
    const { role } = me();
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const has = (...texts: string[]) => {
      const all = texts.join(" ").toLowerCase();
      return words.every((word) => all.includes(word));
    };
    const first = <T>(rows: readonly T[], right: Right, test: (row: T) => boolean): T[] => {
      const found: T[] = [];
      if (words.length === 0 || !may(role, right)) return found;
      for (const row of rows) {
        if (found.length === 5) break;
        if (test(row)) found.push(row);
      }
      return found;
    };
    return {
      orders: first(data.orders, "orders", ({ id, customer }) => has(id, customer)),
      customers: first(data.customers, "customers", ({ name, contact, town }) =>
        has(name, contact, town),
      ),
      products: first(data.products, "products", ({ sku, name }) => has(sku, name)),
    };
  });

/** Forgets what was changed in the sample. */
export const resetSample = () => sample?.startAnew();
