import { sampleShop } from "glowyx-ui";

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

/** What people read, by the names of the props. */
export const text = {
  title: "Delivery and returns",
  description: "What it costs, how long it takes, and how to send something back.",
};

const [standard, express, pickup] = sampleShop.delivery;

const way = (own: { label?: string; price?: string } = {}): DeliveryWayRow => ({
  label: "Standard",
  price: standard?.price ?? "0",
  days: standard?.days ?? [1, 3],
  ...own,
});

/** Where you send to. The first is the one that shows at the start. */
export const places: readonly DeliveryPlace[] = [
  {
    id: "AT",
    label: "Austria",
    ways: [
      { ...way(), freeFrom: sampleShop.freeDeliveryFrom },
      { ...way(express), label: "Before noon" },
      { ...way(pickup), label: "Collect it from the shop" },
    ],
  },
  {
    id: "DE",
    label: "Germany",
    ways: [
      { ...way({ price: "7.90" }), freeFrom: "90.00", days: [2, 4] },
      { ...way({ label: "Express", price: "16.50" }), days: [1, 2] },
    ],
  },
  {
    id: "CH",
    label: "Switzerland",
    ways: [{ ...way({ price: "14.90" }), days: [3, 6] }],
    note: "Swiss tax and duty are paid to the carrier at the door.",
  },
  {
    id: "EU",
    label: "Elsewhere in the EU",
    ways: [{ ...way({ price: "11.90" }), freeFrom: "150.00", days: [3, 7] }],
  },
];

/** One line below the prices. `null` leaves it out. */
export const deliveryNote: string | null =
  "What is ordered before 14:00 on a working day leaves the same day. Furniture comes by van: we call to agree on a day.";

/** How many days people have to send something back, counted from the day it arrives. */
export const returnDays: number = sampleShop.returnDays;

/** What people do, one step after the other. */
export const steps: readonly { title: string; text: string }[] = [
  {
    title: "Say what comes back",
    text: "Open your order and choose the things. The number of the order and your email are enough, without an account.",
  },
  {
    title: "Hand the parcel in",
    text: "The label comes by email, and it is paid for. Any post office takes the parcel.",
  },
  {
    title: "Get your money",
    text: "It goes back the way you paid, at the latest 5 working days after the parcel is here.",
  },
];

/** What can't be sent back. Say it here, before anybody buys. `[]` leaves it out. */
export const exceptions: readonly string[] = [
  "Bread, fruit and soup",
  "Blankets with a name sewn in",
  "Bottles that have been used",
];

/** Where a return begins. `null` leaves the button out. */
export const start: { label: string; href: string } | null = {
  label: "Send something back",
  href: "/returns",
};

/** For what isn't answered here. `null` leaves it out. */
export const contact: { text: string; label: string; href: string } | null = {
  text: "Did something arrive broken? You don't have to send it back first.",
  label: "Write to us with a photo",
  href: `mailto:${sampleShop.email}`,
};

export const currency = "EUR";
export const locale = "en-IE";

export const labels = {
  delivery: "Getting it to you",
  /** At the choice of the country. */
  place: "Where does it go?",
  free: "Free",
  freeFrom: (sum: string) => `Free from ${sum}`,
  days: (least: string, most: string) =>
    least === most
      ? `${least} working ${least === "1" ? "day" : "days"}`
      : `${least} to ${most} working days`,
  returns: "Sending it back",
  /** The number of days, in large. */
  returnDays: (days: string) => `${days} days`,
  returnNote: "from the day it arrives, without a reason, free of charge",
  exceptions: "These stay with you",
};
