import { SampleLogo, sampleShop, type WeeklyHours } from "glowyx-ui";
import type { ReactNode } from "react";

export interface ShopLink {
  label: string;
  href: string;
}

/** One way to get a parcel. */
export interface DeliveryWay {
  label: string;
  /** How long it takes: "1 to 3 working days". */
  time: string;
  /** "0" is written as free. */
  price: string;
  /** From this sum of goods on it costs nothing. */
  freeFrom?: string | undefined;
}

export interface LinkGroup {
  heading: string;
  links: readonly ShopLink[];
}

/** What people read, by the names of the props. */
export const text = {
  rights: "© 2026 Pellwick",
};

/** An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Pellwick" mark={13} />;

const [standard, express, pickup] = sampleShop.delivery;

/** When it comes, and what that costs. `null` leaves the answer out, as with the three others. */
export const delivery: {
  ways: readonly DeliveryWay[];
  note?: string;
  link?: ShopLink;
} | null = {
  ways: [
    {
      label: "Standard",
      time: "1 to 3 working days",
      price: standard?.price ?? "0",
      freeFrom: sampleShop.freeDeliveryFrom,
    },
    { label: "Express", time: "The next working day, before noon", price: express?.price ?? "0" },
    { label: "Collect it", time: "In our shop, after 1 to 2 days", price: pickup?.price ?? "0" },
  ],
  note: "Within Austria. What you order before 14:00 leaves the same day.",
  link: { label: "Delivery to other countries", href: "/delivery-and-returns" },
};

/** How long people have to change their mind. */
export const returns: { days: number; text: string; link?: ShopLink } | null = {
  days: sampleShop.returnDays,
  text: "Without a reason, and the way back is free. You have your money within 5 working days.",
  link: { label: "Send something back", href: "/returns" },
};

/** In words. The marks of payment companies are theirs, and each has rules for how it is shown. */
export const payment: { ways: readonly string[]; note?: string; link?: ShopLink } | null = {
  ways: ["Card", "Bank transfer", "Wallet", "Invoice", "Gift card"],
  note: "In euros, with tax. Nothing is added at the end.",
  link: { label: "More about paying", href: "/help/paying" },
};

const day = [{ start: "09:00", end: "17:00" }];

/** Who answers, and when. The hours are those of the shop, wherever people are. */
export const help: {
  phone?: string;
  hours?: WeeklyHours;
  email?: string;
  link?: ShopLink;
} | null = {
  phone: sampleShop.phone,
  hours: {
    timeZone: sampleShop.timeZone,
    week: { 1: day, 2: day, 3: day, 4: day, 5: day },
  },
  email: sampleShop.email,
  link: { label: "Questions and answers", href: "/help" },
};

/** Up to five. What people look for before they buy stands above them already. */
export const groups: readonly LinkGroup[] = [
  {
    heading: "Shop",
    links: [
      { label: "Everything", href: "/goods" },
      { label: "New this month", href: "/goods?sort=new" },
      { label: "Sale", href: "/sale" },
      { label: "Gift cards", href: "/goods/gift-card" },
    ],
  },
  {
    heading: "Your order",
    links: [
      { label: "Where is my parcel?", href: "/account/orders" },
      { label: "Have something mended", href: "/help/mending" },
      { label: "Your account", href: "/account" },
      { label: "Your saved things", href: "/saved" },
    ],
  },
  {
    heading: "About us",
    links: [
      { label: "Who makes our things", href: "/makers" },
      { label: "The shop in Vienna", href: "/visit" },
      { label: "Work with us", href: "/jobs" },
    ],
  },
];

export const legal: readonly ShopLink[] = [
  { label: "Terms of sale", href: "/terms" },
  { label: "Withdraw from an order", href: "/withdraw" },
  { label: "Privacy", href: "/privacy" },
  { label: "Imprint", href: "/imprint" },
];

export const currency = "EUR";
export const locale = "en-IE";

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The name of the part with the groups of links, for a screen reader. */
  links: "Footer",
  delivery: "When does it come?",
  free: "Free",
  freeFrom: (sum: string) => `Free from ${sum}`,
  returns: "Can I send it back?",
  /** In large, with the number of days as text. */
  returnDays: (days: string) => `${days} days`,
  payment: "How can I pay?",
  help: "Who helps me?",
  /** The words of the hours, such as whether somebody is there now. */
  hours: {
    hours: "When we answer the phone",
    open: (time: string, day?: string) => `Open now, until ${day ? `${day}, ` : ""}${time}`,
    closesSoon: (time: string) => `Open now, only until ${time}`,
    opens: (time: string, day?: string) => `Back ${day ? `${day} ` : ""}at ${time}`,
    closed: "Closed for now",
    localTime: "our time",
    closedDay: "Closed",
    allDay: "All day and night",
    everyDay: "Every day",
    alwaysOpen: "Open day and night",
    range: (start: string, end: string) => `${start} to ${end}`,
    to: "to",
  },
};
