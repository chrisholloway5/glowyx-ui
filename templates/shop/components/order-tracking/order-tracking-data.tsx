import type { InstantLike, PlainDate, PlainTime, ShopOrder } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { pages, site } from "@/content/pages";
import { locale as ourLocale, timeZone as ourTimeZone } from "@/content/shop";

type Address = ShopOrder["addresses"]["delivery"];

export type TrackedState =
  /** The carrier knows of it and hasn't got it yet. */
  | "announced"
  | "preparing"
  | "shipped"
  | "customs"
  | "out-for-delivery"
  | "delivered"
  | "delivery-failed"
  | "ready-for-pickup"
  | "returned"
  | "lost";

export interface TrackedParcel {
  id: string;
  state: TrackedState;
  /** The day it comes or came, or the first and the last that it may. */
  arrives?: PlainDate | readonly [first: PlainDate, last: PlainDate] | undefined;
  /** Between these times, where the carrier says so. */
  window?: readonly [from: PlainTime, to: PlainTime] | undefined;
  /** The day that was promised before, once another one holds. */
  promised?: PlainDate | undefined;
  carrier?: string | undefined;
  trackingNumber?: string | undefined;
  /** The carrier's own page about it. */
  href?: string | undefined;
  /**
   * The newest first, with the time and the offset of the place. Leave out names and house numbers, such as a
   * neighbour's, unless you know who asks.
   */
  events: readonly { at: string; label: string; place?: string | undefined }[];
  /** Where it goes, for everybody: a town, and no street. */
  town?: string | undefined;
  /** Where people collect it. */
  pickup?:
    | { name: string; address: Address; until?: PlainDate | undefined; hours?: string | undefined }
    | undefined;
  /** What is to be done, in place of our own words for its state, with where it is done. */
  next?:
    | {
        text?: string | undefined;
        actions?: readonly { label: string; href: string }[] | undefined;
      }
    | undefined;
  /** Only for somebody who has said who they are: see `whole` of the order. */
  whole?:
    | {
        address?: Address | undefined;
        contents?: readonly { name: string; quantity: number }[] | undefined;
        /** With whom it was left, or where. */
        leftAt?: string | undefined;
        /** What people show to get it. Whoever knows it gets the parcel. */
        code?: string | undefined;
      }
    | undefined;
}

export interface TrackedOrder {
  number: string;
  /** When your server asked the carrier. The page says so, and "today" is that day. */
  asOf: InstantLike;
  parcels: readonly TrackedParcel[];
  /**
   * Whether the visitor has said who they are. Work it out on your server, and send `whole` of a parcel only
   * then: what isn't sent can't be read by somebody to whom the mail was passed on.
   */
  isKnown: boolean;
}

/** What `onFind` gives back: the order, or why there is none. */
export type TrackedAnswer = { order: TrackedOrder } | { error: string };

/** The page hands it in: see components/follow-order.tsx. */
export const order: TrackedOrder | null = null;

/** What people come with when something isn't right. `{number}` is the order's, and `{parcel}` the parcel's. */
export const problems: readonly { label: string; href: string }[] = [
  { label: "It says it came, and it isn't here", href: `${orderLinks.ask}: it isn't here` },
  { label: "Something is broken or wrong", href: `${orderLinks.ask}: something is broken` },
  { label: "Nobody will be at home", href: `${orderLinks.ask}: nobody will be at home` },
];

/** By which "today" is meant. */
export const timeZone = ourTimeZone;
export const locale = ourLocale;

export const text = {
  title: pages.order.title,
  description: `The number stands on the slip in the parcel. If you can't find it, ring ${site.phone}.`,
};

export const labels = {
  /** The form that looks for an order. */
  number: "Order number",
  numberHint: "Such as PW-20418.",
  email: "The e-mail address you ordered with",
  find: "Find the parcel",
  missingNumber: "Enter the number of your order.",
  missingEmail: "Enter the e-mail address you ordered with.",
  wrongEmail:
    "This doesn't look like an e-mail address. It has an @ in the middle, as in name@example.com.",
  /** It names both, and not which of them is wrong: that would tell strangers who orders here. */
  notFound: (number: string) =>
    `There is no order ${number} with this address. Look at both once more: it is the one to which our letter went.`,
  failed: "That didn't work. Please try again.",

  order: (number: string) => `Order ${number}`,
  asOf: (time: string) => `As of ${time}`,
  today: "today",
  tomorrow: "tomorrow",
  /** "13:00 to 15:00". */
  between: (from: string, to: string) => `${from} to ${to}`,
  range: (from: string, to: string) => `between ${from} and ${to}`,

  /** The parcels of one order. */
  parcels: "The parcels of this order",
  parcel: (at: number, of: number) => (of > 1 ? `Parcel ${at} of ${of}` : "Your parcel"),

  /** The title: when it comes, or what has become of it. */
  arrives: (day: string) => `At your door ${day}`,
  late: (day: string) => `It is late: now it comes ${day}`,
  lateUnknown: "It is late, and we don't know the new day yet",
  /** For an order of which no parcel is known yet. */
  noParcels: "No parcel has left yet",
  noParcelsNote: "We write to you as soon as one is on its way.",
  promised: (day: string) => `We had promised it for ${day}. We are sorry.`,
  delivered: (day: string) => `It came ${day}`,
  collect: (until: string) => `It is on the counter until ${until}`,
  titles: {
    announced: "It stands at the door, packed",
    preparing: "We are just packing it",
    shipped: "It is on its way",
    customs: "It is waiting at customs",
    "out-for-delivery": "It is on the van to you",
    delivered: "It is at your door",
    "delivery-failed": "Nobody opened",
    "ready-for-pickup": "It is on the counter",
    returned: "It is on its way back to us",
    lost: "This parcel is lost",
  },
  /** What it means, and what happens next, unless your server says something else. */
  next: {
    announced: "It has its number already. The first news comes when the carrier has scanned it.",
    preparing: "We write to you on the day it leaves.",
    shipped: "",
    customs:
      "That takes a day or two as a rule. If there is something to pay, the carrier writes to you.",
    "out-for-delivery": "",
    delivered: "",
    "delivery-failed": "Nobody was there. The carrier tries again on the next working day.",
    "ready-for-pickup": "",
    returned: "The carrier couldn't hand it over. When it is back here, we write to you.",
    lost: "They have looked everywhere and give it up. It costs you nothing: say whether you want it once more or your money back.",
  },

  progress: "The way of the parcel",
  step: {
    done: "Done",
    current: "Now",
    upcoming: "Not yet",
    failed: "Failed",
    skipped: "Not needed",
  },
  steps: {
    announced: "Announced",
    preparing: "Packed",
    shipped: "On its way",
    customs: "At customs",
    "out-for-delivery": "On the van",
    delivered: "At your door",
    "delivery-failed": "Nobody was there",
    "ready-for-pickup": "On the counter",
    returned: "Sent back",
    lost: "Lost",
  },
  collected: "Fetched",
  events: "What has happened so far",
  /** Below them: a parcel that crosses a border has events of several clocks. */
  clocks: "Each time is that of the place.",
  tracker: {
    noEvents: "Nothing yet. The first news comes when it leaves.",
    showMore: (count: number) => `Show ${count} more`,
    showFewer: "Show fewer",
  },

  goesTo: "Goes to",
  leftWith: "Left with",
  contents: "In this parcel",
  item: (name: string, quantity: number) => (quantity === 1 ? name : `${quantity} × ${name}`),
  collectAt: "You fetch it at",
  hours: "Open",
  code: "Say this at the counter",
  carrier: "Who brings it",
  trackingNumber: "Number of the parcel",
  copyNumber: "Copy the number of the parcel",
  /** For somebody who has only the link. */
  hidden:
    "The address and what is in the parcel aren't shown, since anybody who has the link can open this page.",
  isYours: "Is it yours? Show all of it",
  show: "Show all of it",
  problems: "Something not right?",
};
