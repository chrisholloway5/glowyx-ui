"use client";

import { useNow } from "glowyx-ui";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import type { CartPageItem } from "@/components/cart-page/cart-page-data";
import { goodsPath } from "@/content/pages";
import { type Country, type CountryCode, type DeliveryWay, mostOfOne } from "@/content/shop";
import { tillWords } from "@/content/till-words";
import { colourIn } from "@/content/words";
import { type Arrival, arrivalOf } from "@/lib/arrival";
import { type Live, pricesOf } from "@/lib/prices";
import type { Wanted } from "@/lib/server";
import { type Sums, sumsOf } from "@/lib/sums";
import { type Line, useBasket } from "@/lib/use-basket";
import { useCodes } from "@/lib/use-codes";
import { useCountry } from "@/lib/use-country";
import { type LiveGoods, useLive } from "@/lib/use-live";

export interface TillCode {
  code: string;
  /** What it does, in words. */
  label?: string | undefined;
  /** What it takes off, and "0.00" for one that sends the parcel for nothing. */
  saving?: string | undefined;
  /** Why it doesn't count at the moment. */
  error?: string | undefined;
}

export interface Arrived {
  number: string;
  /** It came to light when somebody was about to order once more. That second order wasn't placed. */
  isEarlier?: boolean;
}

export interface Till extends Pick<LiveGoods, "failed" | "ask"> {
  country: Country;
  setCountry: (code: CountryCode) => void;
  /** Whether the browser has told what is in the basket. */
  known: boolean;
  basket: ReturnType<typeof useBasket>;
  /** The lines as they are now: with the price, the stock and what has changed. */
  items: readonly CartPageItem[];
  later: readonly CartPageItem[];
  /** What can be ordered of them. */
  wanted: readonly Wanted[];
  /** How many things that are. */
  count: number;
  codes: readonly TillCode[];
  /** Those that count, for the server. */
  codesInUse: readonly string[];
  /** What it comes to with the usual way of a parcel. The till works it out for each of the others. */
  sums: Sums;
  sumsFor: (way: DeliveryWay) => Sums;
  /** When it would be there. `null` until the page knows what time it is. */
  arrival: Arrival | null;
  arrivalFor: (way: DeliveryWay) => Arrival | null;
  /** The last thing that was put in, for the drawer to mark. */
  added: string | undefined;
  setAdded: (id: string) => void;
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
  /** An order whose answer came late, when its page was gone. */
  arrived: Arrived | undefined;
  setArrived: (order: Arrived | undefined) => void;
  /** The number of the last order since the site was opened. */
  ordered: string | undefined;
  setOrdered: (number: string) => void;
}

const TillContext = createContext<Till | null>(null);

/** The basket with its prices, codes and sums: the same for the header, the slip, the basket's page and the till. */
export function useTill(): Till {
  const till = useContext(TillContext);
  if (!till) throw new Error("useTill needs the TillProvider of app/layout.tsx around it.");
  return till;
}

const words = ({ options }: Line) =>
  Object.fromEntries(
    Object.entries(options).map(([name, value]) => [
      name,
      name === "Colour" ? colourIn(value) : value,
    ]),
  );

/** Its page, with the same colour and size chosen. */
const hrefOf = ({ slug, options }: Line) => {
  const chosen = Object.entries(options).map(([name, value]) => [name.toLowerCase(), value]);
  return `${goodsPath}${slug}${chosen.length > 0 ? `?${new URLSearchParams(chosen)}` : ""}`;
};

/** One line as the page shows it: what the server says of it, or else what is known from the day it was put in. */
function itemOf(line: Line, country: Country, live: Live | undefined): CartPageItem {
  const { currency, tax } = country;
  const { price, was } = live ?? pricesOf(line.own, currency);
  const stock = live?.stock ?? mostOfOne;
  const isGone = stock <= 0;
  const quantity = isGone ? line.quantity : Math.min(line.quantity, stock);
  return {
    id: line.id,
    name: line.name,
    quantity,
    price,
    ...(was && { was }),
    ...(line.seen.currency === currency && { priceThen: line.seen.price }),
    max: Math.max(1, Math.min(stock, mostOfOne)),
    href: hrefOf(line),
    options: words(line),
    image: line.image,
    taxRate: tax[line.tax],
    ...(isGone && { unavailable: true, note: tillWords.soldOut, noteTone: "warning" as const }),
    ...(!isGone &&
      quantity < line.quantity && {
        note: tillWords.fewer(quantity),
        noteTone: "warning" as const,
      }),
  };
}

export function TillProvider({ children }: { children: ReactNode }) {
  const { country, setCountry } = useCountry();
  const basket = useBasket();
  const { lines, later, codes, known } = basket;
  const [added, setAdded] = useState<string>();
  const [isOpen, setOpen] = useState(false);
  const [arrived, setArrived] = useState<Arrived>();
  const [ordered, setOrdered] = useState<string>();
  const now = useNow();

  const ids = useMemo(() => [...lines, ...later].map(({ id }) => id), [lines, later]);
  const { live, failed, ask } = useLive(ids, country.code, known);

  const items = useMemo(
    () => lines.map((line) => itemOf(line, country, live?.[line.id])),
    [lines, country, live],
  );
  const kept = useMemo(
    () => later.map((line) => itemOf(line, country, live?.[line.id])),
    [later, country, live],
  );
  const wanted = useMemo(
    () => items.flatMap(({ id, quantity, unavailable }) => (unavailable ? [] : [{ id, quantity }])),
    [items],
  );
  const answers = useCodes(codes, wanted, country.code);

  const { currency, ways } = country;
  const goods = items
    .filter(({ unavailable }) => !unavailable)
    .map(({ price, quantity, taxRate = 0 }) => ({ price: String(price), quantity, taxRate }));
  const savings = answers.flatMap(({ answer }) =>
    answer && "saving" in answer ? [answer.saving] : [],
  );
  const sumsFor = (parcel: DeliveryWay) => sumsOf(goods, { parcel, savings, currency });
  const arrivalFor = ({ days }: DeliveryWay) => (now ? arrivalOf(days, now) : null);
  const [usual] = ways;
  const sums = usual ? sumsFor(usual) : sumsOf(goods, { parcel: null, savings, currency });
  const till: Till = {
    ...{ country, setCountry, known, basket, items, later: kept, wanted, failed, ask },
    ...{ sums, sumsFor, arrivalFor, added, setAdded, isOpen, setOpen, arrived, setArrived },
    ...{ ordered, setOrdered },
    arrival: usual ? arrivalFor(usual) : null,
    count: wanted.reduce((sum, { quantity }) => sum + quantity, 0),
    codes: answers.map(({ code, answer }) =>
      answer && "saving" in answer
        ? {
            code,
            label: answer.label,
            saving: sums.savings.find((each) => each.code === code)?.saving,
          }
        : { code, error: answer?.error },
    ),
    codesInUse: savings.map(({ code }) => code),
  };
  return <TillContext value={till}>{children}</TillContext>;
}
