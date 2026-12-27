import { formatDate, formatMoney, type PlainDate } from "glowyx-ui";
import { site } from "./pages";
import { locale } from "./shop";

/**
 * All other words of the pages: what stands on buttons, what the shop answers. The sections have theirs beside them,
 * in components/<section>/<section>-data.tsx. For another language translate those files, this one, content/shop.ts,
 * content/site.ts and the articles, and change `locale` in content/shop.ts.
 */

/** Colours as people read them. In the articles they are keys, which stand in addresses and in names of files. */
const colourNames: Readonly<Record<string, string>> = {
  Beech: "Beech",
  Black: "Black",
  Blue: "Blue",
  Green: "Green",
  Jute: "Jute",
  Natural: "Natural",
  Red: "Red",
  White: "White",
};
export const colourIn = (key: string): string => colourNames[key] ?? key;

export const money = (amount: string, currency: string): string =>
  formatMoney(amount, { currency, locale });
export const longDay = (day: PlainDate): string =>
  formatDate(day, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
export const shortDay = (day: PlainDate): string =>
  formatDate(day, { locale, parts: { weekday: "short", day: "numeric", month: "short" } });

export const things = (count: number): string => (count === 1 ? "1 thing" : `${count} things`);

export const pictureWords = {
  wall: (name: string, colour?: string) =>
    `${name}${colour ? `, ${colour}` : ""}, on its board before a painted wall`,
  near: (name: string, colour?: string) => `${name}${colour ? `, ${colour}` : ""}, from near`,
  measures: (name: string, { width, height }: { width: number; height: number }) =>
    `${name} with its measures: ${width} cm wide and ${height} cm high`,
  madeBy: (name: string, trade: string) => `${name}, ${trade}`,
  /** Beside a review. */
  bought: "Bought",
  us: site.name,
};

/** What the shop says to a code. */
export const codeWords = {
  unknown: "We don't know this code. Look at each letter again.",
  over: (day: PlainDate) => `This code ended on ${longDay(day)}.`,
  least: (amount: string, currency: string) =>
    `This code counts from ${money(amount, currency)} on.`,
  percent: (percent: number) => `${percent} per cent off the goods`,
  post: "The parcel costs nothing",
};

/** What the server answers, where it is no order. */
export const answers = {
  transfer: "Bank transfer",
  invoice: "Invoice",
  card: "Card",
  short: (name: string, left: number) =>
    left === 0
      ? `Somebody else has just bought the last one: ${name}. Take it out of your basket, and the rest can go.`
      : `There are only ${left} left of ${name}. Change the number in your basket, and it can go.`,
  changed:
    "Something has another price than when you opened this page. Please look at the sum again.",
  refused: "Your bank said no. Try once more, or choose another way to pay.",
  neverCame: "Your order never reached us. You can place it again.",
  /** Somebody wants the letters about an order elsewhere, and it is packed or on its way. */
  noChange: "It is too late to change this here. Write to us, and we look at it.",
  unknownOrder: "We have no order with this number and this address.",
  unknownKind: "We don't know this article.",
  tooLate:
    "This order can't be sent back any more, or it hasn't come yet. Write to us, and we look at it.",
  backAlready:
    "Some of this is on its way back already. Open this page again, and it shows what is left.",
};

/** What happens to a parcel. */
export const parcelWords = {
  handed: "Handed to the carrier",
  van: "On the van",
  there: "At your door",
  carrier: "Towpath Parcels",
};

/** The choice of the country, which decides the money. */
export const countryWords = {
  label: "We send to",
  option: (country: string, currency: string) => `${country}, in ${currency}`,
};

/** What comes up below the search in the header, above all of it. */
export const findWords = { things: "On our shelves" };
