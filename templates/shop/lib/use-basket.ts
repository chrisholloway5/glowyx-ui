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
  /** The orders whose goods were taken out already, so that two tabs don't take them out twice. */
  done: string[];
}

const empty: Kept = { lines: [], later: [], codes: [], done: [] };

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
    done: list(kept.done).filter(isText),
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
    (line: Line) => setValue((last) => ({ ...last, lines: withMore(last.lines, line) })),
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
        return line ? { ...last, [to]: withMore(last[to], { ...line, quantity }) } : last;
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
        return { ...last, [from]: without(last[from], id), [to]: withMore(last[to], line) };
      }),
    [setValue],
  );
  const setCodes = useCallback(
    (change: (codes: readonly string[]) => readonly string[]) =>
      setValue((last) => ({ ...last, codes: [...change(last.codes)] })),
    [setValue],
  );
  /** After an order: what was bought goes, and what was put in meanwhile, in another tab, stays. */
  const takeOut = useCallback(
    (order: string, bought: readonly { id: string; quantity: number }[]) =>
      setValue((last) =>
        last.done.includes(order)
          ? last
          : {
              ...last,
              codes: [],
              done: [...last.done, order].slice(-10),
              lines: last.lines.flatMap((line) => {
                const gone = bought.find(({ id }) => id === line.id)?.quantity ?? 0;
                const quantity = line.quantity - gone;
                return quantity > 0 ? [{ ...line, quantity }] : [];
              }),
            },
      ),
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
      takeOut,
    }),
    [value, known, add, setQuantity, remove, move, dropLater, putBack, setCodes, takeOut],
  );
}
