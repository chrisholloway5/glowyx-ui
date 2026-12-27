import { useRemembered } from "glowyx-ui";
import { useCallback, useMemo, useRef } from "react";
import { type Currency, currencies, keptDays, mostOfOne } from "@/content/shop";
import type { Priced } from "./prices";

/**
 * One kind in the basket: its number in the stock, how many, and what the page needs to show it before the server has
 * answered. `seen` is what it cost when it was put in, so that a change can be told.
 */
export interface Line {
  id: string;
  quantity: number;
  slug: string;
  name: string;
  options: Readonly<Record<string, string>>;
  image: string;
  tax: "standard" | "books";
  seen: { price: string; currency: Currency };
  /** Its price in pounds, as the page had it. Another currency is worked out from it until the server has answered. */
  own: Priced;
}

interface Kept {
  lines: Line[];
  /** What somebody has put aside for later. */
  later: Line[];
  codes: string[];
  /**
   * The id that these goods will be ordered with. It lies beside them, so every window that shows them has the same
   * one: two that order in the same moment send one order twice, and your server takes the second for what it is.
   */
  order: string;
  /** The orders whose goods were taken out already, so that two tabs don't take them out twice. */
  done: Placed[];
  /** The number of the order that the goods went with, until something is put in again. */
  last: string | null;
}

/** An order that has arrived. */
interface Placed {
  /** The id it was sent with. */
  order: string;
  /** The number that the shop gave it. */
  number: string;
  /** The ids that the steps of the till have for it. */
  asked: readonly string[];
}

const empty: Kept = { lines: [], later: [], codes: [], order: "", done: [], last: null };

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const isText = (value: unknown): value is string => typeof value === "string";

const isAmount = (value: unknown): value is string =>
  isText(value) && /^\d{1,9}(\.\d{1,3})?$/.test(value);

const lineIn = (raw: unknown): Line[] => {
  const line = (raw ?? {}) as Partial<Line>;
  const { id, quantity, slug, name, options, image, tax, seen, own } = line;
  if (!isText(id) || !isText(slug) || !isText(name) || !isText(image)) return [];
  if (!Number.isInteger(quantity) || Number(quantity) < 1) return [];
  if (!options || !Object.values(options).every(isText)) return [];
  if (!isAmount(seen?.price) || !(seen.currency in currencies)) return [];
  if (!isAmount(own?.price) || !Object.values(own.prices ?? {}).every(isAmount)) return [];
  return [
    {
      ...{ id, slug, name, options, image, seen },
      own: { price: own.price, ...(own.prices && { prices: own.prices }) },
      quantity: Math.min(Number(quantity), mostOfOne),
      tax: tax === "books" ? tax : "standard",
    },
  ];
};

/** What was stored may come from an older version of the shop, and anybody can write into it. */
function parse(raw: unknown): Kept | undefined {
  const kept = raw as Partial<Kept> | null;
  if (!kept || !Array.isArray(kept.lines)) return undefined;
  const list = (value: unknown) => (Array.isArray(value) ? value : []);
  return {
    lines: kept.lines.flatMap(lineIn),
    later: list(kept.later).flatMap(lineIn),
    codes: list(kept.codes).filter(isText),
    order: isText(kept.order) ? kept.order : "",
    done: list(kept.done).flatMap((one) =>
      isText(one?.order) && isText(one.number) ? [{ ...one, asked: list(one.asked) }] : [],
    ),
    last: isText(kept.last) ? kept.last : null,
  };
}

const without = (lines: readonly Line[], id: string) => lines.filter((line) => line.id !== id);

/** Puts so many of it to those that are there already, up to the most that one order can have. */
const withMore = (lines: readonly Line[], line: Line): Line[] => {
  const there = lines.find(({ id }) => id === line.id);
  if (!there) return [...lines, { ...line, quantity: Math.min(line.quantity, mostOfOne) }];
  const quantity = Math.min(there.quantity + line.quantity, mostOfOne);
  // What it costs now counts for all of them: whoever puts in one more has just seen it.
  return lines.map((each) => (each === there ? { ...line, quantity } : each));
};

/** The basket. It is still there after a reload, and the same in every tab. */
export function useBasket() {
  const { value, setValue, known } = useRemembered<Kept>("shop-basket", {
    defaultValue: empty,
    days: keptDays.basket,
    parse,
  });
  const add = useCallback(
    (line: Line) =>
      setValue((last) => ({ ...last, lines: withMore(last.lines, line), last: null })),
    [setValue],
  );
  const setQuantity = useCallback(
    (id: string, quantity: number) =>
      setValue((last) => ({
        ...last,
        lines:
          quantity > 0
            ? last.lines.map((line) => (line.id === id ? { ...line, quantity } : line))
            : without(last.lines, id),
      })),
    [setValue],
  );
  /** What was taken out while the page is open, so that it can be put back whole. */
  const out = useRef(new Map<string, Line>());
  const takeFrom = useCallback(
    (list: "lines" | "later", id: string) =>
      setValue((last) => {
        const line = last[list].find((each) => each.id === id);
        if (line) out.current.set(id, line);
        return { ...last, [list]: without(last[list], id) };
      }),
    [setValue],
  );
  const remove = useCallback((id: string) => takeFrom("lines", id), [takeFrom]);
  const dropLater = useCallback((id: string) => takeFrom("later", id), [takeFrom]);
  const putBack = useCallback(
    (id: string, quantity: number, to: "lines" | "later" = "lines") =>
      setValue((last) => {
        const line = out.current.get(id);
        if (!line) return last;
        return { ...last, [to]: withMore(last[to], { ...line, quantity }), last: null };
      }),
    [setValue],
  );
  /** Takes one out of what is put aside, or out of the basket, and puts it into the other. */
  const move = useCallback(
    (id: string, to: "lines" | "later") =>
      setValue((last) => {
        const from = to === "lines" ? "later" : "lines";
        const line = last[from].find((each) => each.id === id);
        if (!line) return last;
        const moved = { [from]: without(last[from], id), [to]: withMore(last[to], line) };
        return { ...last, ...moved, last: null };
      }),
    [setValue],
  );
  const setCodes = useCallback(
    (change: (codes: readonly string[]) => readonly string[]) =>
      setValue((last) => ({ ...last, codes: [...change(last.codes)] })),
    [setValue],
  );
  /** Gives the goods the id of their order. After one that was refused they need another: `over` is the old one. */
  const nameOrder = useCallback(
    (over = "") => setValue((last) => (last.order === over ? { ...last, order: newId() } : last)),
    [setValue],
  );
  /** After an order: what was bought goes, and what was put in meanwhile, in another tab, stays. */
  const takeOut = useCallback(
    (placed: Placed, bought: readonly { id: string; quantity: number }[]) =>
      setValue((last) =>
        last.done.some(({ order }) => order === placed.order)
          ? last
          : {
              ...last,
              codes: [],
              // Whatever is put in next is another order.
              order: newId(),
              done: [...last.done, placed].slice(-10),
              last: placed.number,
              lines: last.lines.flatMap((line) => {
                const gone = bought.find(({ id }) => id === line.id)?.quantity ?? 0;
                const quantity = line.quantity - gone;
                return quantity > 0 ? [{ ...line, quantity }] : [];
              }),
            },
      ),
    [setValue],
  );
  /** On a device that shall know of no order any more. */
  const forgetOrders = useCallback(
    () => setValue((last) => ({ ...last, done: [], last: null })),
    [setValue],
  );
  return useMemo(
    () => ({
      ...value,
      known,
      add,
      setQuantity,
      remove,
      move,
      dropLater,
      putBack,
      setCodes,
      nameOrder,
      takeOut,
      forgetOrders,
    }),
    [
      value,
      known,
      add,
      setQuantity,
      remove,
      move,
      dropLater,
      putBack,
      setCodes,
      nameOrder,
      takeOut,
      forgetOrders,
    ],
  );
}
