import {
  addDays,
  type CheckoutValues,
  fromMinor,
  type PlainDate,
  type ShopOrderLine,
  type ShopShipment,
  toInstant,
  toMinor,
} from "glowyx-ui";
import { isOver, refundFor, returnedBefore } from "@/components/return-request/return-request-sums";
import { site } from "@/content/pages";
import { type CountryCode, leavesUntil, returnDays, timeZone } from "@/content/shop";
import { pretendWords } from "@/content/till-words";
import { answers, codeWords, parcelWords } from "@/content/words";
import { arrivalOf, dayIn } from "./arrival";
import { kindOf, kindWords, taxOf, thumbOf } from "./goods";
import { countryOf, type Live, priceIn, pricesOf } from "./prices";
import type {
  BackAnswer,
  BackRequest,
  CodeAnswer,
  OrderAnswer,
  OrderRequest,
  PlacedOrder,
  Wanted,
} from "./server";
import { type Saving, sumsOf } from "./sums";
import type { Line } from "./use-basket";

/**
 * Plays the server until you have one: it keeps orders and stock in this browser, takes its time, and does what servers
 * do, the unpleasant things too. Nobody hears of an order, and no money moves. Throw this file away with the last
 * `pretend` in lib/server.ts.
 */

/** What one can set at the till and in the basket, to see what happens then. */
export type Trouble = "none" | "dearer" | "gone" | "offline";
export const troubles: readonly Trouble[] = ["none", "dearer", "gone", "offline"];

/** What the bank is to say. The fields for the payment hand it in. */
export type BankSays = "yes" | "no" | "ask" | "lost";

interface Store {
  /** The ids of which it was said that they never came. */
  refused: string[];
  orders: (PlacedOrder & { id: string; email: string; bank: BankSays })[];
  /** How many were bought here, by the number of the kind. */
  sold: Record<string, number>;
  /** The numbers of the returns, by the id that the page gave them. */
  returned: Record<string, string>;
  trouble: Trouble;
}

const KEY = "shop-pretend";
const nothing: Store = { orders: [], sold: {}, returned: {}, refused: [], trouble: "none" };
/** Where the browser keeps nothing, it lasts as long as the page. */
let memory: Store = nothing;

function read(): Store {
  try {
    const found = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (found && Array.isArray(found.orders)) return { ...nothing, ...found };
  } catch {}
  return memory;
}

function write(change: Partial<Store>): void {
  memory = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {}
}

export const troubleNow = (): Trouble => read().trouble;
export const setTrouble = (trouble: Trouble): void => write({ trouble });

async function answer(signal?: AbortSignal, after = 350): Promise<void> {
  await new Promise((done) => setTimeout(done, after));
  signal?.throwIfAborted();
  if (read().trouble === "offline") throw new Error("No server is there.");
}

/**
 * One after the other, also from several windows, as on a server that takes the goods off its stock and places the
 * order in one step. What one window has stored takes a moment until the next one sees it.
 */
async function inTurn<T>(work: () => T): Promise<T> {
  // A page without https has no locks.
  if (!navigator.locks) return work();
  return navigator.locks.request(KEY, async () => {
    try {
      return work();
    } finally {
      await new Promise((seen) => setTimeout(seen, 60));
    }
  });
}

/** The dearer ones cost a tenth more, and of those that are gone none is left. */
function liveOf(
  id: string,
  country: CountryCode,
  trouble: Trouble = read().trouble,
): Live | undefined {
  const found = kindOf(id);
  if (!found) return undefined;
  const { sold } = read();
  const { currency } = countryOf(country);
  const { price, was } = pricesOf(found.kind, currency);
  const cents = toMinor(price, currency);
  return {
    price: trouble === "dearer" ? fromMinor(Math.round(cents * 1.1), currency) : price,
    was: trouble === "dearer" ? undefined : was,
    stock: trouble === "gone" ? 0 : Math.max(0, found.kind.stock - (sold[id] ?? 0)),
  };
}

export async function askGoods(
  ids: readonly string[],
  country: CountryCode,
  signal?: AbortSignal,
): Promise<Record<string, Live>> {
  await answer(signal);
  return Object.fromEntries(
    ids.flatMap((id) => {
      const live = liveOf(id, country);
      return live ? [[id, live]] : [];
    }),
  );
}

export async function askLines(wanted: readonly Wanted[], country: CountryCode): Promise<Line[]> {
  await answer();
  return wanted.flatMap(({ id, quantity }) => {
    const found = kindOf(id);
    const live = liveOf(id, country);
    if (!found || !live?.stock) return [];
    const { article, kind } = found;
    const { price, prices } = kind;
    return [
      {
        ...{ id, slug: article.slug, name: article.name, options: kind.options, tax: article.tax },
        quantity: Math.min(quantity, live.stock),
        image: thumbOf(article, kind),
        seen: { price: live.price, currency: countryOf(country).currency },
        own: { price, ...(prices && { prices }) },
      },
    ];
  });
}

/** The codes. On your server, and nowhere else: what a browser gets, anybody can read. */
const codes: Readonly<
  Record<
    string,
    { does: { percent: number } | { freeDelivery: true }; least?: string; until?: PlainDate }
  >
> = {
  SPRING10: { does: { percent: 10 } },
  LINEN20: { does: { percent: 20 }, least: "100.00" },
  FREEPOST: { does: { freeDelivery: true } },
  SUMMER26: { does: { percent: 15 }, until: "2026-08-31" },
};

function lookUp(code: string, lines: readonly Wanted[], country: CountryCode): CodeAnswer {
  const found = codes[code];
  if (!found) return { error: codeWords.unknown };
  if (found.until && dayIn(Date.now()) > found.until) return { error: codeWords.over(found.until) };
  if (found.least) {
    const { currency } = countryOf(country);
    const least = priceIn(found.least, currency);
    const goods = lines.reduce(
      (sum, { id, quantity }) =>
        sum + toMinor(liveOf(id, country)?.price ?? "0", currency) * quantity,
      0,
    );
    if (goods < toMinor(least, currency)) return { error: codeWords.least(least, currency) };
  }
  const saving = { code, ...found.does } as Saving;
  return {
    saving,
    label: "percent" in saving ? codeWords.percent(saving.percent) : codeWords.post,
  };
}

export async function askCode(
  code: string,
  lines: readonly Wanted[],
  country: CountryCode,
): Promise<CodeAnswer> {
  await answer();
  return lookUp(code, lines, country);
}

/** Five figures that don't follow each other, so that a number says nothing of how much is sold. */
function newNumber(): string {
  const [drawn = 0] = crypto.getRandomValues(new Uint32Array(1));
  return `PW-${30_000 + (drawn % 60_000)}`;
}

const wordOf = (values: CheckoutValues, name: string) => String(values[name] ?? "").trim();
const addressIn = (values: CheckoutValues, from: "delivery" | "billing") => ({
  name: wordOf(values, `${from}.name`),
  company: wordOf(values, `${from}.company`) || undefined,
  line1: wordOf(values, `${from}.line1`),
  line2: wordOf(values, `${from}.line2`) || undefined,
  city: wordOf(values, `${from}.city`),
  region: wordOf(values, `${from}.region`) || undefined,
  postalCode: wordOf(values, `${from}.postalCode`),
  country: wordOf(values, `${from}.country`),
});

const lineOf = (
  { id, quantity }: Wanted,
  country: CountryCode,
  at: number,
  trouble?: Trouble,
): ShopOrderLine[] => {
  const found = kindOf(id);
  const live = liveOf(id, country, trouble);
  if (!found || !live) return [];
  const { article, kind } = found;
  const { currency } = countryOf(country);
  return [
    {
      id: `${at + 1}`,
      productId: article.slug,
      variantId: id,
      name: article.name,
      options: kind.options,
      picture: { src: thumbOf(article, kind), alt: kindWords(kind), width: 800, height: 1000 },
      quantity,
      price: live.price,
      total: fromMinor(toMinor(live.price, currency) * quantity, currency),
      taxRate: taxOf(article, countryOf(country)),
    },
  ];
};

const ourAddress = {
  line1: site.address.lines.join(", "),
  city: site.address.city,
  postalCode: site.address.postcode,
  country: site.address.country,
};

/** The order that comes out of a request, by the prices of this moment and never by those of the browser. */
function orderFrom(request: OrderRequest, number: string, now: number, trouble?: Trouble) {
  const country = countryOf(request.country);
  const { currency } = country;
  const way = country.ways.find(({ id }) => id === request.way) ?? country.ways[0];
  const lines = request.lines.flatMap((line, at) => lineOf(line, request.country, at, trouble));
  const found = request.codes.map((code) => lookUp(code, request.lines, request.country));
  const savings = found.flatMap((each) => ("saving" in each ? [each] : []));
  const sums = sumsOf(lines, {
    parcel: way ?? null,
    savings: savings.map(({ saving }) => saving),
    currency,
  });
  const off = sums.savings.reduce((sum, { saving }) => sum + toMinor(saving, currency), 0);
  const { first, last, leaves } = arrivalOf(way?.days ?? [1, 2], now);
  const isLater = request.method !== "card";
  const order: PlacedOrder = {
    number,
    shop: site.name,
    placedAt: new Date(now).toISOString(),
    // Whoever sends the money by themselves is waited for.
    status: request.method === "transfer" ? "awaiting-payment" : "placed",
    customer: {
      name: wordOf(request.values, "delivery.name"),
      email: wordOf(request.values, "email"),
      guest: true,
    },
    lines,
    shipments: [],
    currency,
    amounts: {
      goods: sums.goods,
      ...(off > 0 && {
        discount: {
          label: savings.map(({ saving }) => saving.code).join(", "),
          amount: fromMinor(off, currency),
        },
      }),
      shipping: sums.delivery ?? "0",
      total: sums.total,
      taxes: sums.taxes,
    },
    payment: isLater
      ? {
          kind: request.method === "transfer" ? "bank" : "invoice",
          label: request.method === "transfer" ? answers.transfer : answers.invoice,
          state: request.method === "transfer" ? "open" : "later",
          until: addDays(dayIn(now), request.method === "transfer" ? 7 : 14),
          ...(request.method === "transfer" && {
            transfer: { holder: site.name, iban: "GB00 XXXX 0000 0000 0000 00", reference: number },
          }),
        }
      : { kind: "card", label: answers.card, last4: "4242", state: "paid" },
    addresses: {
      delivery: addressIn(request.values, "delivery"),
      billing: addressIn(
        request.values,
        request.values["billing.same"] === false ? "billing" : "delivery",
      ),
    },
    arrives: last,
    country: country.code,
    expected: [first, last],
    changeUntil: toInstant(`${leaves}T${leavesUntil}`, timeZone),
    ...(way?.id === "fetch" && {
      pickup: { name: site.name, address: ourAddress, until: addDays(first, 10) },
      pickupCode: number.slice(-4),
    }),
  };
  return { order, sums };
}

export async function placeOrder(request: OrderRequest): Promise<OrderAnswer> {
  await answer(undefined, 900);
  return inTurn(() => place(request));
}

function place(request: OrderRequest): OrderAnswer {
  const { orders, sold, refused } = read();
  // The same id again: the answer got lost, or two windows have sent the same basket. The order is there.
  const there = orders.find(({ id }) => id === request.id);
  if (there) return { number: there.number };
  if (refused.includes(request.id)) return { error: answers.neverCame, notCharged: true };

  const short = request.lines.find(
    ({ id, quantity }) => quantity > (liveOf(id, request.country)?.stock ?? 0),
  );
  const { order, sums } = orderFrom(request, newNumber(), Date.now());
  if (short) {
    const found = kindOf(short.id);
    const left = liveOf(short.id, request.country)?.stock ?? 0;
    return { error: answers.short(found?.article.name ?? "", left), notCharged: true };
  }
  if (sums.total !== request.amount) return { changed: sums, error: answers.changed };

  const bank = request.method === "card" ? (request.payment as BankSays) : "yes";
  if (bank === "no") return { error: answers.refused, notCharged: true };
  const soldNow = { ...sold };
  for (const { id, quantity } of request.lines) soldNow[id] = (soldNow[id] ?? 0) + quantity;
  const placed = { ...order, id: request.id, email: order.customer.email, bank };
  write({ orders: [...orders, placed].slice(-40), sold: soldNow });
  if (bank === "ask") return { status: "confirm" };
  // The order is placed, and nobody is told.
  if (bank === "lost") throw new Error("The answer got lost.");
  return { number: order.number };
}

export async function checkOrder(id: string): Promise<OrderAnswer> {
  await answer(undefined, 700);
  return inTurn((): OrderAnswer => {
    const found = read().orders.find((each) => each.id === id);
    if (found) return { number: found.number };
    // Nobody has it: so nothing was taken, and the buyer can order again. Should it still come, it is refused.
    write({ refused: [...read().refused, id].slice(-40) });
    return { error: answers.neverCame, notCharged: true, step: "check" };
  });
}

const at = (day: PlainDate, time: string) => toInstant(`${day}T${time}`, timeZone);

/** How far an order is by now: packed on the day it leaves, and at the door on the first day it may be there. */
function grown(order: PlacedOrder, now: number): PlacedOrder {
  if (order.status === "awaiting-payment") return order;
  if (order.pickup) {
    const isReady = now >= new Date(at(order.expected[0], "10:00")).getTime();
    return { ...order, status: isReady ? "ready-for-pickup" : "preparing" };
  }
  const leaves = dayIn(order.changeUntil ?? order.placedAt);
  const steps: { at: string; label: string; place: string; status: ShopShipment["status"] }[] = [
    {
      at: at(leaves, "15:20"),
      label: parcelWords.handed,
      place: site.address.city,
      status: "shipped" as const,
    },
    {
      at: at(order.expected[0], "07:40"),
      label: parcelWords.van,
      place: order.addresses.delivery.city ?? "",
      status: "out-for-delivery" as const,
    },
    {
      at: at(order.expected[0], "11:15"),
      label: parcelWords.there,
      place: order.addresses.delivery.city ?? "",
      status: "delivered" as const,
    },
  ].filter((step) => new Date(step.at).getTime() <= now);
  const last = steps.at(-1);
  if (!last) {
    const isPacked = now > new Date(order.placedAt).getTime() + 3_600_000;
    return { ...order, status: isPacked ? "preparing" : "placed" };
  }
  const isThere = last.status === "delivered";
  return {
    ...order,
    changeUntil: undefined,
    status: last.status,
    shipments: [
      {
        id: `${order.number}-1`,
        lines: order.lines.map(({ id, quantity }) => ({ lineId: id, quantity })),
        status: last.status,
        carrier: parcelWords.carrier,
        trackingNumber: `QX${order.number.slice(3)}0417GB`,
        events: [...steps].reverse().map(({ status, ...event }) => event),
        arrives: isThere ? order.expected[0] : order.expected[1],
      },
    ],
    ...(isThere && { returnBy: addDays(order.expected[0], returnDays) }),
  } as PlacedOrder;
}

const sampleGuest = pretendWords.guest;

const samples: readonly {
  number: string;
  days: number;
  lines: readonly Wanted[];
  method: string;
}[] = [
  {
    number: "PW-20440",
    days: 1,
    lines: [
      { id: "WA-201-WH-12", quantity: 1 },
      { id: "DR-306", quantity: 2 },
    ],
    method: "card",
  },
  {
    number: sampleGuest.number,
    days: 9,
    lines: [
      { id: "CA-401-L", quantity: 1 },
      { id: "DR-302-48", quantity: 2 },
      { id: "ME-507", quantity: 1 },
    ],
    method: "card",
  },
  {
    number: "PW-20377",
    days: 58,
    lines: [
      { id: "SW-101-BL", quantity: 1 },
      { id: "SW-105-WH", quantity: 1 },
    ],
    method: "invoice",
  },
];

const sampleOrder = ({ number, days, lines, method }: (typeof samples)[number], now: number) => {
  const placed = new Date(at(addDays(dayIn(now), -days), "10:12")).getTime();
  const values = {
    email: sampleGuest.email,
    "delivery.name": "Friederike Schweinsteiger-Oberländerhausen",
    "delivery.line1": "17 Heron Rise",
    "delivery.city": "Marlhythe",
    "delivery.postalCode": "QX1 6RD",
    "delivery.country": "GB",
  };
  const request = {
    id: number,
    lines,
    codes: [],
    country: "GB",
    way: "parcel",
    values,
    method,
    amount: "",
    payment: "",
  };
  // At the prices of its day, whatever is being tried out at the moment.
  const { order } = orderFrom(request as OrderRequest, number, placed, "none");
  return { ...order, payment: { ...order.payment, state: "paid" as const } };
};

const same = (one: string, other: string) =>
  one.trim().localeCompare(other.trim(), "en", { sensitivity: "accent" }) === 0;

/** What a line can be exchanged for: another kind of the same thing at the same price, so that no money moves. */
function withExchanges(order: PlacedOrder): PlacedOrder {
  const exchanges = ({ variantId, price }: ShopOrderLine) => {
    const kinds = kindOf(variantId)?.article.kinds ?? [];
    return kinds.flatMap((kind) => {
      const live = liveOf(kind.id, order.country);
      if (kind.id === variantId || live?.price !== price) return [];
      return [{ value: kind.id, label: kindWords(kind), soldOut: live.stock <= 0 }];
    });
  };
  return { ...order, lines: order.lines.map((line) => ({ ...line, exchanges: exchanges(line) })) };
}

export async function findOrder(
  number: string,
  email: string,
  signal?: AbortSignal,
): Promise<PlacedOrder | null> {
  await answer(signal);
  return orderOf(number, email);
}

function orderOf(number: string, email: string): PlacedOrder | null {
  const now = Date.now();
  const mine = read().orders.find((each) => same(each.number, number) && same(each.email, email));
  if (mine) return withExchanges(grown(mine, now));
  const sample = samples.find(
    (each) => same(each.number, number) && same(sampleGuest.email, email),
  );
  if (!sample) return null;
  const grownUp = withExchanges(grown(sampleOrder(sample, now), now));
  const back = read().orders.find((each) => each.number === sample.number);
  return back ? { ...grownUp, returns: back.returns } : grownUp;
}

export async function changeEmail(
  order: { number: string; email: string },
  next: string,
): Promise<{ error: string } | undefined> {
  await answer();
  return inTurn(() => writeTo(order, next));
}

function writeTo({ number, email }: { number: string; email: string }, next: string) {
  const found = orderOf(number, email);
  if (!found) return { error: answers.unknownOrder };
  // The page may be open since before that.
  if (!found.changeUntil || Date.now() >= Date.parse(found.changeUntil)) {
    return { error: answers.noChange };
  }
  const { orders } = read();
  const mine = orders.find((each) => each.number === found.number);
  const order = mine ?? { ...found, id: found.number, bank: "yes" as const };
  const changed = { ...order, email: next, customer: { ...order.customer, email: next } };
  write({ orders: [...orders.filter((each) => each !== mine), changed] });
  return undefined;
}

export async function sendBack(request: BackRequest): Promise<BackAnswer> {
  await answer();
  return inTurn(() => takeBack(request));
}

function takeBack(request: BackRequest): BackAnswer {
  const found = orderOf(request.number, request.email);
  if (!found) return { error: answers.unknownOrder };
  const sendBy = addDays(dayIn(Date.now()), 14);
  const { orders, returned: before } = read();
  // The same once more: its answer got lost.
  const known = before[request.id];
  if (known) return { number: known, code: known, sendBy };
  // Those in place of which it was made are over.
  const over = new Set(request.replaces?.map((id) => before[id]));
  const order = { ...found, returns: found.returns?.filter(({ id }) => !over.has(id)) };

  if (!order.returnBy || isOver(order.returnBy, Date.now(), timeZone)) {
    return { error: answers.tooLate };
  }
  // Another window may have sent the same back meanwhile.
  const gone = returnedBefore(order);
  const isThere = ({ lineId, quantity }: BackRequest["lines"][number]) => {
    const line = order.lines.find(({ id }) => id === lineId);
    return line && quantity > 0 && quantity <= line.quantity - (gone.get(lineId) ?? 0);
  };
  if (request.lines.length === 0 || !request.lines.every(isThere)) {
    return { error: answers.backAlready };
  }

  // What goes back for money or credit, and what it comes to: worked out here, whatever the page has said.
  const back = request.lines.filter(({ exchangeFor }) => !exchangeFor);
  const { total } = refundFor(
    order,
    back.map(({ lineId, quantity }) => ({ id: lineId, quantity })),
    { fee: "0", deliveryBack: true },
  );
  if (request.refund !== null && Number(request.refund) !== Number(total)) {
    return { error: "", refund: total };
  }
  const start = `RE-${order.number.slice(3)}-`;
  const count = Object.values(before).filter((each) => each.startsWith(start)).length;
  const number = `${start}${count + 1}`;
  const kept = orders.find((each) => each.number === order.number);
  const returned = {
    ...(kept ?? { ...order, id: order.number, email: "", bank: "yes" as const }),
    returns: [
      ...(order.returns ?? []),
      {
        id: number,
        lines: request.lines.map(({ lineId, quantity }) => ({ lineId, quantity })),
        status: "label-ready" as const,
        reason: request.lines[0]?.reason ?? "",
        requestedAt: new Date().toISOString(),
        refund: total,
      },
    ],
  };
  write({
    orders: [...orders.filter((each) => each !== kept), returned],
    returned: { ...before, [request.id]: number },
  });
  return { number, code: number, sendBy };
}

export async function tellWhenBack(
  id: string,
  _email: string,
): Promise<{ error: string } | undefined> {
  await answer();
  return kindOf(id) ? undefined : { error: answers.unknownKind };
}
