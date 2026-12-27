import type { ReactElement, ReactNode } from "react";
import { type MoneyAmount, multiplyMoney, sumMoney } from "./money.js";

export interface CartItem {
  /**
   * Which line it is. The same thing in another size is another line. It has to be the same again after
   * Undo: take that of the goods, and not one that your shop gives each line anew.
   */
  id: string;
  /** What it is, such as "Linen shirt". */
  name: string;
  /** How many of it there are. */
  quantity: number;
  /** What one costs. */
  price: MoneyAmount;
  /** What one cost before. */
  was?: MoneyAmount | null | undefined;
  /** What all of them cost, where that isn't the price times the quantity, as with three for two. */
  total?: MoneyAmount | null | undefined;
  /** The address of its picture, or a picture of your own such as an `<svg>`. */
  image?: string | ReactElement | null | undefined;
  /** The address of its page. */
  href?: string | undefined;
  /** What was chosen: `{ Colour: "Moss", Size: "M" }`. */
  options?: Readonly<Record<string, ReactNode>> | undefined;
  /** The least, the most and the step of its quantity. */
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  /** What it is measured in, such as `"kilogram"`. It counts as one thing then. */
  unit?: string | ((quantity: number) => string) | undefined;
  /** What has to be known about it, such as "Only 2 left". */
  note?: ReactNode | undefined;
  /** Default `"info"`. */
  noteTone?: "info" | "warning" | "error" | undefined;
  /** It can't be bought any more: it stays in the list and isn't counted. Default `false`. */
  unavailable?: boolean | undefined;
}

/** One line of the list. */
export interface CartEntry {
  item: CartItem;
  /** Whether the shop has it in the cart. What was taken out here stays in the list without. */
  isIn: boolean;
}

/** What shows of a line before the shop has saved it. */
export interface CartDraft {
  quantity: number;
  pending: boolean;
}

/** What was taken out here, and where it stood. */
export interface KeptLines {
  /** All lines as they stood when the last one was taken out. */
  order: readonly string[];
  items: ReadonlyMap<string, { item: CartItem; isGone: boolean }>;
}

export const nothingKept: KeptLines = { order: [], items: new Map() };

/**
 * The lines to show: what is in the cart in the shop's order, and what was taken out here where it
 * stood. That place it keeps when it comes back, though the shop may put it at the end.
 */
export function arrangeLines(items: readonly CartItem[], kept: KeptLines): CartEntry[] {
  // By "more than none", which leaves out NaN too.
  const inCart = items.filter(({ quantity }) => quantity > 0);
  const lines = inCart
    .filter(({ id }) => !kept.items.has(id))
    .map((item): CartEntry => ({ item, isIn: true }));
  for (const [index, id] of kept.order.entries()) {
    const held = kept.items.get(id);
    if (!held) continue;
    const item = inCart.find((each) => each.id === id);
    if (!item && !held.isGone) continue;
    // Behind the nearest of those that stood before it.
    const places = lines.map((line) => line.item.id);
    let place = -1;
    for (let before = index - 1; before >= 0 && place < 0; before--) {
      place = places.indexOf(kept.order[before] ?? "");
    }
    lines.splice(place + 1, 0, { item: item ?? held.item, isIn: item !== undefined });
  }
  return lines;
}

/** Holds the place of a line that is being taken out. */
export function keepLine(kept: KeptLines, shown: readonly CartEntry[], item: CartItem): KeptLines {
  return {
    order: shown.map((line) => line.item.id),
    items: new Map(kept.items).set(item.id, { item, isGone: true }),
  };
}

/** It is back in the cart. It keeps its place, but goes when the shop takes it out. */
export function releaseLine(kept: KeptLines, id: string): KeptLines {
  const held = kept.items.get(id);
  if (!held?.isGone) return kept;
  return { ...kept, items: new Map(kept.items).set(id, { ...held, isGone: false }) };
}

/** So many of it. What the shop asked for the whole line was for the quantity it had, and goes with that. */
export const withQuantity = (item: CartItem, quantity: number): CartItem =>
  quantity === item.quantity ? item : { ...item, quantity, total: undefined };

const isAmount = (amount: MoneyAmount | null | undefined): amount is MoneyAmount =>
  amount != null && String(amount).trim() !== "" && Number.isFinite(Number(amount));

/** What so many of it cost. The shop's own sum is right only for the quantity that the shop knows. */
export function lineTotal(
  item: CartItem,
  quantity: number,
  currency: string | undefined,
): MoneyAmount | null {
  if (quantity === item.quantity && isAmount(item.total)) return item.total;
  if (!isAmount(item.price)) return null;
  // Without a currency an amount is written as a plain number, and two digits are usual.
  return multiplyMoney(item.price, quantity, currency ?? "EUR");
}

export interface CartSum {
  /** Pieces, not lines. */
  count: number;
  /** All lines together, or null while the price of one is missing. */
  goods: string | null;
  /** What there is to pay. */
  total: MoneyAmount | null;
}

/** What the cart holds, as it shows now. `total` is what the shop has worked out for what it knows. */
export function cartSum(
  lines: readonly CartEntry[],
  drafts: ReadonlyMap<string, CartDraft>,
  currency: string | undefined,
  total?: MoneyAmount | null,
): CartSum {
  const code = currency ?? "EUR";
  let count = 0;
  const now: (MoneyAmount | null)[] = [];
  const before: (MoneyAmount | null)[] = [];
  for (const { item, isIn } of lines) {
    if (item.unavailable) continue;
    const saved = isIn ? item.quantity : 0;
    const quantity = drafts.get(item.id)?.quantity ?? saved;
    if (quantity > 0) {
      count += item.unit === undefined ? Math.ceil(quantity) : 1;
      now.push(lineTotal(item, quantity, code));
    }
    if (saved > 0) before.push(lineTotal(item, saved, code));
  }
  const add = (amounts: readonly (MoneyAmount | null)[]) =>
    amounts.every((amount) => amount !== null) ? sumMoney(amounts, code) : null;
  const goods = add(now);
  if (!isAmount(total)) return { count, goods, total: goods };
  const was = add(before);
  if (goods === was || goods === null || was === null) return { count, goods, total };
  const moved = sumMoney([total, goods, takenOff(was)], code);
  return { count, goods, total: Number(moved) < 0 ? sumMoney([], code) : moved };
}

const takenOff = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : `-${amount}`);

/** What the controls of each line are called: its name, and what was chosen where a name comes twice. */
export function controlNames(lines: readonly CartEntry[]): Map<string, string> {
  const times = new Map<string, number>();
  for (const { item } of lines) times.set(item.name, (times.get(item.name) ?? 0) + 1);
  return new Map(
    lines.map(({ item }) => {
      const chosen = Object.values(item.options ?? {}).filter(
        (value) => typeof value === "string" || typeof value === "number",
      );
      const isAlone = times.get(item.name) === 1;
      return [item.id, isAlone ? item.name : [item.name, ...chosen].join(", ")];
    }),
  );
}

type Fields = Readonly<Record<string, unknown>>;

const isSame = (a: Fields, b: Fields, same: (a: unknown, b: unknown, key: string) => boolean) => {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && same(a[key], b[key], key))
  );
};

/** Whether nothing about it has changed, though the page may write its items anew at each render. */
export function isSameItem(a: CartItem, b: CartItem): boolean {
  if (a === b) return true;
  return isSame({ ...a }, { ...b }, (one, other, key) =>
    key === "options" && one && other
      ? isSame(one as Fields, other as Fields, Object.is)
      : Object.is(one, other),
  );
}
