import { orderLinks } from "@/content/order-words";
import { pages } from "@/content/pages";
import {
  countries,
  returnDays as days,
  leavesUntil,
  locale as ourLocale,
  ownCurrency,
} from "@/content/shop";

/** One way to send something, with what it costs and how long it takes. */
export interface DeliveryWayRow {
  label: string;
  /** For the whole parcel. "0" is written as free. */
  price: string;
  /** From this sum of goods on it costs nothing. */
  freeFrom?: string | undefined;
  /** The least and the most working days. */
  days: readonly [least: number, most: number];
}

/** A country, or several with the same prices. */
export interface DeliveryPlace {
  id: string;
  label: string;
  ways: readonly DeliveryWayRow[];
  /** For a country that pays in its own money. Default: that of the section. */
  currency?: string | undefined;
  /** What else has to be known there, such as duties. */
  note?: string | undefined;
}

export const text = {
  title: pages.delivery.title,
  description: "What it costs, when it is there, and how it comes back if it has to.",
};

/** The same ways and prices as in the till: they stand in content/shop.ts. */
export const places: readonly DeliveryPlace[] = countries.map(({ code, name, currency, ways }) => ({
  id: code,
  label: name,
  currency,
  ways: ways.map((way) => ({
    ...{ label: way.title, price: way.price, days: way.days },
    ...(way.freeFrom && { freeFrom: way.freeFrom }),
  })),
}));

export const deliveryNote: string | null =
  `What is ordered by ${leavesUntil} on a working day leaves the same day. Everything goes in one parcel, in paper and straw, and the box is one that has been used before.`;

/** How many days people have to send something back, counted from the day it arrives. */
export const returnDays: number = days;

export const steps: readonly { title: string; text: string }[] = [
  {
    title: "Say what comes back",
    text: "The number of the order and your e-mail address are enough. You don't need an account.",
  },
  {
    title: "Hand it in",
    text: "At any post office, with a code that you say or a label that you print. The label is on us.",
  },
  {
    title: "Get your money",
    text: "A day after it is here, and the way you paid. Or something else in its place, if you like.",
  },
];

export const exceptions: readonly string[] = [
  "Soap and wax that has been opened",
  "Line and twine that we have cut for you",
];

export const start: { label: string; href: string } | null = {
  label: pages.giveBack.title,
  href: pages.giveBack.href,
};

export const contact: { text: string; label: string; href: string } | null = {
  text: "Something came broken? Then don't send it back.",
  label: "Write to us, best with a photograph",
  href: orderLinks.ask.replace("{number}", "Something is broken"),
};

export const currency: string = ownCurrency;
export const locale = ourLocale;

export const labels = {
  delivery: "To you",
  /** At the choice of the country. */
  place: "Where does it go?",
  free: "Free",
  freeFrom: (sum: string) => `Free from ${sum} on`,
  days: (least: string, most: string) =>
    least === most
      ? `${least} working ${least === "1" ? "day" : "days"}`
      : `${least} to ${most} working days`,
  returns: "And back to us",
  /** The number of days, in large. */
  returnDays: (days: string) => `${days} days`,
  returnNote: "from the day it came, without a reason, and it costs you nothing",
  exceptions: "These have to stay with you",
};
