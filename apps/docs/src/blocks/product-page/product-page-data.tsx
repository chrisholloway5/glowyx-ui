import {
  type BreadcrumbsEntry,
  type BuyBoxPromise,
  type DeliveryWay,
  type InstantLike,
  SHOP_NOW,
  type ShopProduct,
  type SizeGuideMeasure,
  type SizeGuideSize,
  type SizeGuideUnit,
  sampleProducts,
  sampleShop,
  type VariantPickerMessage,
} from "glowyx-ui";
import { PackageOpenIcon, WrenchIcon } from "lucide-react";

const [coat] = sampleProducts;
if (!coat) throw new Error("There are no sample products.");

/** What the page is about. Its name is the title. */
export const product: ShopProduct = coat;

export const trail: readonly BreadcrumbsEntry[] = [
  { label: "Home", href: "/" },
  { label: "Clothes", href: "/clothes" },
  { label: coat.name },
];

/** Below the price. A shop has to say whether the tax is in it, and that delivery comes on top. */
export const note: { text: string; link?: { label: string; href: string } } | null = {
  text: "Tax included.",
  link: { label: "What delivery costs", href: "/delivery-and-returns" },
};

export interface ProductPageSizes {
  /** The option whose values are the sizes. */
  option: string;
  /** Their ids are the option's values. */
  sizes: readonly SizeGuideSize[];
  measures: readonly SizeGuideMeasure[];
}

/** What the sizes measure, in centimetres. People can switch to inches. */
export const guide: ProductPageSizes | null = {
  option: "Size",
  sizes: [
    { id: "XS", labels: { Letter: "XS" }, measures: { chest: [82, 87], length: 100 } },
    { id: "S", labels: { Letter: "S" }, measures: { chest: [88, 95], length: 102 } },
    { id: "M", labels: { Letter: "M" }, measures: { chest: [96, 103], length: 104 } },
    { id: "L", labels: { Letter: "L" }, measures: { chest: [104, 111], length: 107 } },
    { id: "XL", labels: { Letter: "XL" }, measures: { chest: [112, 120], length: 109 } },
  ],
  measures: [
    { id: "chest", label: "Your chest" },
    { id: "length", label: "The coat's back" },
  ],
};

/** The day it arrives, and until when to order for it. Work it out on your server. */
export const delivery: DeliveryWay | null = {
  arrives: "2026-01-15",
  orderBy: "2026-01-13T14:00:00+01:00",
  price: 0,
};

/** The time on your server. Leave it out, and the clock of the visitor counts. */
export const now: InstantLike | undefined = SHOP_NOW;
export const timeZone = sampleShop.timeZone;

/** Two to four, each in a line. */
export const promises: readonly BuyBoxPromise[] = [
  {
    icon: <PackageOpenIcon />,
    text: "Send it back within 60 days, free of charge",
    href: "/delivery-and-returns",
  },
  { icon: <WrenchIcon />, text: "Mended for five years" },
];

/** The options that stand in the address, "/goods/rain-coat?colour=fern", so that a link leads to one. */
export const address: readonly string[] = ["Colour"];

/** The most of it in one order. */
export const most = 10;

/** For a product that isn't sold any more: what came after it. It takes the place of the choices. */
export const successor: { name: string; href: string } | null = null;

export const currency = sampleShop.currency;
export const locale = "en-IE";

const ofItem = (item: string | undefined) => (item ? `, ${item}` : "");

export const labels = {
  trail: "Breadcrumb",
  /** On a phone the way back is one link. */
  back: (place: string) => `Back to ${place}`,
  /** Opens the table of sizes. */
  guide: "Size guide",
  guideTitle: (name: string) => `Sizes, ${name}`,
  guideLost: "The table couldn't be loaded. Please press again.",
  close: "Close",
  /** In place of the choices, when it isn't sold any more. */
  gone: "We don't make this any more.",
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
  otherPhoto: "The picture shows another version",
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
    "in-stock": "In stock",
    low: (count: number | null) => (count === null ? "Only a few left" : `Only ${count} left`),
    "out-of-stock": "Sold out",
    "pre-order": "Not out yet",
    "back-order": "On its way to us",
  },
  box: {
    choose: (option: string) => `Choose a ${option.toLowerCase()}`,
    failed: "That didn't work. Please try again.",
    quantity: "Quantity",
    fewer: (count: number) => `Only ${count} left, so the quantity is now ${count}.`,
    notify: "Tell me when it is back",
    email: "Your email",
    emailHint: "One message when it is back, and nothing else.",
    /** The answer until you hand in `onNotify`, so that nobody waits for a message. */
    sample: "This page isn't connected to a shop yet, so your address was noted nowhere.",
    noted: (email: string, item: string) => `We will write to ${email} when ${item} is back.`,
  },
  quantity: {
    quantity: (item: string | undefined) => `Quantity${ofItem(item)}`,
    increase: (item: string | undefined) => `One more${ofItem(item)}`,
    decrease: (item: string | undefined) => `One less${ofItem(item)}`,
    max: (max: string) => `${max} is the most in one order`,
    min: (min: string) => `At least ${min}`,
  },
  action: {
    add: "Add to cart",
    preOrder: "Order it ahead",
    backOrder: "Order it ahead",
    soldOut: "Sold out",
    added: "In the cart",
    error: "Try again",
    item: ofItem,
    addedMessage: (item: string | undefined) => `${item ?? "It"} is in your cart`,
  },
  estimate: {
    arrives: (day: string) => `Arrives ${day}`,
    near: (day: string, date: string) => `${day}, ${date}`,
    within: (time: string) => `Order within ${time}`,
    by: (moment: string) => `Order by ${moment}`,
    price: (price: string) => `Delivery ${price}`,
    free: "Free delivery",
    freeFrom: (amount: string) => `Free delivery from ${amount}`,
    later: "You see the day at the checkout",
  },
};
