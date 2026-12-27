import type { WeeklyHours } from "glowyx-ui";
import type { ReactNode } from "react";
import { footerLinks, footerWords } from "@/content/footer";
import { orderLinks } from "@/content/order-words";
import { goodsPath, pages, shelfPage, site } from "@/content/pages";
import { departments, locale as ourLocale, ownCurrency, returnDays } from "@/content/shop";
import { answers } from "@/content/words";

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
export const text = { rights: footerWords.rights };

/** The name as it stands on the sign above the door. */
export const brand: ReactNode = (
  <span className="font-bold font-sign text-2xl/8 text-enamel">{site.name}</span>
);

/** When it comes, and what that costs. components/site-footer.tsx gives the ways to the visitor's own country. */
export const delivery: {
  ways: readonly DeliveryWay[];
  note?: string;
  link?: ShopLink;
} | null = null;

/** How long people have to change their mind. */
export const returns: { days: number; text: string; link?: ShopLink } | null = {
  days: returnDays,
  text: "From the day it came, without a reason, and the way back costs you nothing.",
  link: { label: pages.giveBack.title, href: pages.giveBack.href },
};

/** In words. The marks of payment companies are theirs, and each has rules for how it is shown. */
export const payment: { ways: readonly string[]; note?: string; link?: ShopLink } | null = {
  ways: [answers.card, answers.transfer, answers.invoice],
  note: "The tax is in every price. Nothing is added at the end.",
  link: { label: "How paying goes", href: `${pages.terms.href}#paying` },
};

/** Who answers, and when. The hours are those of the shop, wherever people are. */
export const help: {
  phone?: string;
  hours?: WeeklyHours;
  email?: string;
  link?: ShopLink;
} | null = {
  phone: site.phone,
  hours: site.phoneWeek,
  email: site.email,
  link: { label: "Something came broken", href: orderLinks.ask.replace("{number}", "Broken") },
};

/** Up to five. What people look for before they buy stands above them already. */
export const groups: readonly LinkGroup[] = [
  {
    heading: "On the walls",
    links: departments.flatMap(({ id }) => {
      const page = shelfPage(id);
      return page ? [{ label: page.title, href: page.href }] : [];
    }),
  },
  {
    heading: "Your order",
    links: [pages.orders, pages.order, pages.giveBack, pages.delivery].map(({ title, href }) => ({
      label: title,
      href,
    })),
  },
  {
    heading: "At the counter",
    links: [
      { label: "The Weekly Round", href: `${goodsPath}weekly-round` },
      { label: "Who makes it", href: `${pages.home.href}#makers` },
      { label: "What is broken gets mended", href: `${pages.terms.href}#broken` },
      ...footerLinks,
    ],
  },
];

/** They stand in the last group already. */
export const legal: readonly ShopLink[] = [];

export const currency: string = ownCurrency;
export const locale = ourLocale;

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The name of the part with the groups of links, for a screen reader. */
  links: "Footer",
  delivery: "When does it come?",
  free: "Free",
  freeFrom: (sum: string) => `Free from ${sum} on`,
  returns: "Can I send it back?",
  /** In large, with the number of days as text. */
  returnDays: (days: string) => `${days} days`,
  payment: "How can I pay?",
  help: "Who helps me?",
  /** The words of the hours, such as whether somebody is there now. */
  hours: {
    hours: "When we pick up",
    open: (time: string, day?: string) => `We are there now, until ${day ? `${day}, ` : ""}${time}`,
    closesSoon: (time: string) => `We are there now, only until ${time}`,
    opens: (time: string, day?: string) => `Back ${day ? `${day} ` : ""}at ${time}`,
    closed: "Closed for now",
    localTime: "our time",
    closedDay: "Closed",
    allDay: "All day and night",
    everyDay: "Every day",
    alwaysOpen: "Always there",
    range: (start: string, end: string) => `${start} to ${end}`,
    to: "to",
  },
};
