import type {
  BreadcrumbsEntry,
  BuyBoxPromise,
  DeliveryWay,
  InstantLike,
  ShopProduct,
  SizeGuideMeasure,
  SizeGuideSize,
  SizeGuideUnit,
  VariantPickerMessage,
} from "glowyx-ui";
import { PackageOpenIcon, WrenchIcon } from "lucide-react";
import { pages, site } from "@/content/pages";
import {
  mostOfOne,
  locale as ourLocale,
  timeZone as ourTimeZone,
  ownCurrency,
  returnDays,
} from "@/content/shop";

/** What the page is about: each page passes its own article. */
export const product: ShopProduct = {
  ...{ id: "", slug: "", name: "", maker: "", category: "", description: "", options: [] },
  ...{ variants: [], pictures: [], facts: [], care: [], rating: null, reviews: 0, taxRate: 0 },
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  addedAt: "2024-01-01",
};

export const trail: readonly BreadcrumbsEntry[] = [
  { label: site.name, href: pages.home.href },
  { label: pages.shelves.title, href: pages.shelves.href },
];

/** Below the price. A shop has to say whether the tax is in it, and that delivery comes on top. */
export const note: { text: string; link?: { label: string; href: string } } | null = {
  text: "Tax is in it. A parcel comes on top.",
  link: { label: "What it costs", href: pages.delivery.href },
};

export interface ProductPageSizes {
  /** The option whose values are the sizes. */
  option: string;
  /** Their ids are the option's values. */
  sizes: readonly SizeGuideSize[];
  measures: readonly SizeGuideMeasure[];
}

/** What the sizes measure. Our sizes say it themselves: 8 litres are 8 litres. */
export const guide: ProductPageSizes | null = null;

/** The day it arrives, and until when to order for it. The page works it out by the shop's clock: see lib/arrival.ts. */
export const delivery: DeliveryWay | null = null;

/** The time on your server. Leave it out, and the clock of the visitor counts. */
export const now: InstantLike | undefined = undefined;
export const timeZone = ourTimeZone;

/** Two to four, each in a line. */
export const promises: readonly BuyBoxPromise[] = [
  {
    icon: <PackageOpenIcon />,
    text: `${returnDays} days to send it back, also after you have used it once`,
    href: pages.delivery.href,
  },
  { icon: <WrenchIcon />, text: "If it breaks too soon, whoever made it makes you a new one" },
];

/** The options that stand in the address, "/goods/enamel-bucket?colour=Blue", so that a link leads to one. */
export const address: readonly string[] = ["Colour", "Size"];

/** The most of it in one order. */
export const most = mostOfOne;

/** For a product that isn't sold any more: what came after it. It takes the place of the choices. */
export const successor: { name: string; href: string } | null = null;

export const currency: string = ownCurrency;
export const locale = ourLocale;

const ofItem = (item: string | undefined) => (item ? `, ${item}` : "");

export const labels = {
  trail: "Where you are",
  /** On a phone the way back is one link. */
  back: (place: string) => `Back to ${place}`,
  /** Opens the table of sizes. */
  guide: "Size guide",
  guideLost: "The table didn't load. Please press again.",
  guideTitle: (name: string) => `Sizes, ${name}`,
  close: "Close",
  /** In place of the choices, when it isn't sold any more. */
  gone: "Nobody makes this any more.",
  /** The way to what came after it. */
  next: (name: string) => `See the ${name}`,
  /** In the table of sizes. */
  sizes: {
    size: "Size",
    caption: (units: SizeGuideUnit) => `Measures in ${units === "in" ? "inches" : "centimetres"}`,
    unit: "Unit",
    yours: "Your size",
    soldOut: "Sold out",
    range: (from: string, to: string) => `${from} to ${to}`,
  },
  /** The bar at the foot of a phone. */
  bar: (name: string) => `Buy ${name}`,
  rating: (stars: number, reviews: number) =>
    `${stars} of 5 stars, ${reviews === 1 ? "1 review" : `${reviews} reviews`}`,
  photos: (name: string) => `Pictures of ${name}`,
  /** On the picture, when there is none of what is chosen. */
  otherPhoto: "The picture shows another colour",
  /** For a link to a colour that is gone. The page begins with one that there is. */
  oldLink: "What this link led to isn't sold any more. This is what there is now.",
  gallery: {
    pictures: "Pictures",
    choose: "Choose a picture",
    picture: (at: number, count: number) => `Picture ${at} of ${count}`,
    video: (name: string) => `${name}, video`,
    position: (at: number, count: number) => `${at} of ${count}`,
    previous: "Previous picture",
    next: "Next picture",
    enlarge: "Enlarge",
    none: "No picture",
  },
  price: {
    now: (price: string) => `Now ${price}`,
    was: (price: string) => `Was ${price}`,
    from: (price: string) => `From ${price}`,
    /** The law of many countries asks for it beside a reduced price. */
    lowest: (price: string, days: number) => `Lowest price in the last ${days} days: ${price}`,
    per: (price: string, unit: string) => `${price} per ${unit}`,
    perShort: (price: string, unit: string) => `${price}/${unit}`,
  },
  options: {
    soldOut: (value: string) => `${value}, sold out`,
    notMade: (value: string, others: readonly string[]) =>
      `${value}, not made in ${others.join(", ")}`,
    changedFrom: (value: string) => `changed from ${value}`,
    choose: "Choose",
    /** Beside a kind of which there are few. */
    few: (count: number) => `only ${count} left`,
    /** Said after a change, with the new price. */
    message: ({ names, price, stock, soldOut }: VariantPickerMessage) =>
      `${names.join(", ")}${price ? `: ${price}` : ""}${soldOut ? ", sold out" : stock ? `, ${stock}` : ""}`,
  },
  stock: {
    "in-stock": "On the shelf",
    low: (count: number | null) => (count === null ? "Only a few left" : `Only ${count} left`),
    "out-of-stock": "Sold out",
    "pre-order": "Not out yet",
    "back-order": "On its way to us",
  },
  box: {
    choose: (option: string) => `Choose a ${option.toLowerCase()}`,
    failed: "That didn't work. Please try again.",
    quantity: "How many",
    fewer: (count: number) => `Only ${count} left, so that is what stands here now.`,
    notify: "Tell me when it is back",
    email: "Your e-mail address",
    emailHint: "One letter when it is back, and then we forget your address.",
    /** The answer until you hand in `onNotify`, so that nobody waits for a message. */
    sample: "This page isn't connected to a shop yet, so your address was noted nowhere.",
    noted: (email: string, item: string) => `We will write to ${email} when ${item} is back.`,
  },
  quantity: {
    quantity: (item: string | undefined) => `How many${ofItem(item)}`,
    increase: (item: string | undefined) => `One more${ofItem(item)}`,
    decrease: (item: string | undefined) => `One less${ofItem(item)}`,
    max: (max: string) => `${max} is the most in one order`,
    min: (min: string) => `At least ${min}`,
  },
  action: {
    add: "Into the basket",
    preOrder: "Order it ahead",
    backOrder: "Order it ahead",
    soldOut: "Sold out",
    added: "It is in",
    error: "Try again",
    item: ofItem,
    addedMessage: (item: string | undefined) => `${item ?? "It"} is in your basket`,
  },
  estimate: {
    arrives: (day: string) => `Arrives ${day}`,
    near: (day: string, date: string) => `${day}, ${date}`,
    within: (time: string) => `Order within ${time}`,
    by: (moment: string) => `Order by ${moment}`,
    price: (price: string) => `Delivery ${price}`,
    free: "Free delivery",
    freeFrom: (amount: string) => `Free delivery from ${amount}`,
    later: "You see the day at the till",
  },
};
