import type { InstantLike, PlainDate, PlainTime, ShopOrder } from "glowyx-ui";
import { sampleOrders, sampleShop } from "glowyx-ui";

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

const order5306 = sampleOrders.find(({ number }) => number === "5306");
if (!order5306) throw new Error("There is no sample order 5306.");
const [first, second] = order5306.shipments;
if (!first || !second) throw new Error("The sample order 5306 has two parcels.");

const town = order5306.addresses.delivery.city;

/** What somebody sees who has nothing but the link: no name, no street, and not what is in the parcels. */
export const order: TrackedOrder | null = {
  number: "5306",
  asOf: "2026-01-13T13:02:00+01:00",
  isKnown: false,
  parcels: [
    {
      id: "1",
      state: "delivered",
      arrives: "2026-01-12",
      carrier: first.carrier,
      trackingNumber: first.trackingNumber,
      town,
      events: [
        { at: "2026-01-12T10:42:00+01:00", label: "Left with a neighbour", place: "Wien" },
        { at: "2026-01-12T07:55:00+01:00", label: "Out for delivery", place: "Wien" },
        { at: "2026-01-09T16:30:00+01:00", label: "Handed to Fennpost", place: "Linz" },
      ],
    },
    {
      id: "2",
      state: "out-for-delivery",
      arrives: "2026-01-13",
      window: ["13:00", "15:00"],
      carrier: second.carrier,
      trackingNumber: second.trackingNumber,
      town,
      events: [
        { at: "2026-01-13T08:10:00+01:00", label: "Out for delivery", place: "Wien" },
        { at: "2026-01-13T03:25:00+01:00", label: "Sorted", place: "Wien" },
        { at: "2026-01-12T06:35:00+01:00", label: "Arrived in the country", place: "Wien" },
        // It comes from the lamp's maker, where it is an hour earlier.
        { at: "2026-01-10T21:10:00+00:00", label: "On its way", place: "Porto" },
        { at: "2026-01-09T15:45:00+00:00", label: "Handed to Fennpost", place: "Braga" },
      ],
    },
  ],
};

/** What people come with when something isn't right. `{number}` is the order's, and `{parcel}` the parcel's. */
export const problems: readonly { label: string; href: string }[] = [
  { label: "It says delivered, and it isn't here", href: "/orders/{number}/problem?what=missing" },
  { label: "Something is broken or wrong", href: "/orders/{number}/problem?what=broken" },
  { label: "I won't be at home", href: "/orders/{number}/delivery" },
];

/** The zone of the place to which it goes, by which "today" is meant. */
export const timeZone = sampleShop.timeZone;
export const locale = "en-IE";

export const text = {
  title: "Where is my parcel?",
  description:
    "Enter the number from the email that confirmed your order. You don't need an account.",
};

export const labels = {
  /** The form that looks for an order. */
  number: "Order number",
  numberHint: "Four digits, such as 5306.",
  email: "The email you ordered with",
  find: "Find the parcel",
  missingNumber: "Enter the number of your order.",
  missingEmail: "Enter the email you ordered with.",
  wrongEmail:
    "This doesn't look like an email address. It has an @ in the middle, as in name@example.com.",
  /** It names both, and not which of them is wrong: that would tell strangers who orders here. */
  notFound: (number: string) =>
    `There is no order ${number} with this email. Look at both once more: it is the email to which the confirmation went.`,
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
  arrives: (day: string) => `Arrives ${day}`,
  late: (day: string) => `It is late: now it arrives ${day}`,
  lateUnknown: "It is late, and we don't know the new day yet",
  /** For an order of which no parcel is known yet. */
  noParcels: "No parcel has left yet",
  noParcelsNote: "We write to you as soon as one is on its way.",
  promised: (day: string) => `It was promised for ${day}. We are sorry.`,
  delivered: (day: string) => `Delivered ${day}`,
  collect: (until: string) => `Ready to collect until ${until}`,
  titles: {
    announced: "The carrier is about to fetch it",
    preparing: "We are packing it",
    shipped: "It is on its way",
    customs: "It is waiting at customs",
    "out-for-delivery": "It is out for delivery",
    delivered: "It was delivered",
    "delivery-failed": "The delivery didn't work",
    "ready-for-pickup": "It is ready to collect",
    returned: "It is on its way back to us",
    lost: "This parcel is lost",
  },
  /** What it means, and what happens next, unless your server says something else. */
  next: {
    announced: "It has its number already. The first news comes when the carrier has scanned it.",
    preparing: "We write to you as soon as it leaves.",
    shipped: "",
    customs:
      "That takes a day or two as a rule. If there is something to pay, the carrier writes to you.",
    "out-for-delivery": "",
    delivered: "",
    "delivery-failed": "Nobody was there. The carrier tries again on the next working day.",
    "ready-for-pickup": "",
    returned: "The carrier couldn't hand it over. When it is back here, we write to you.",
    lost: "The carrier has searched for it and gives it up. This costs you nothing: we send it again or give you the money back, whichever you like.",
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
    "out-for-delivery": "Out for delivery",
    delivered: "Delivered",
    "delivery-failed": "Nobody was there",
    "ready-for-pickup": "Ready to collect",
    returned: "Sent back",
    lost: "Lost",
  },
  collected: "Collected",
  events: "All that has happened",
  /** Below them: a parcel that crosses a border has events of several clocks. */
  clocks: "Each time is that of the place.",
  tracker: {
    noEvents: "The carrier has told us nothing yet",
    showMore: (count: number) => `Show ${count} more`,
    showFewer: "Show fewer",
  },

  goesTo: "Goes to",
  leftWith: "Left with",
  contents: "In this parcel",
  item: (name: string, quantity: number) => (quantity === 1 ? name : `${quantity} × ${name}`),
  collectAt: "Collect at",
  hours: "Open",
  code: "Your code",
  carrier: "Carrier",
  trackingNumber: "Tracking number",
  copyNumber: "Copy the tracking number",
  /** For somebody who has only the link. */
  hidden:
    "The address and what is in the parcel aren't shown, since anybody who has the link can open this page.",
  isYours: "Is it yours? Show all of it",
  show: "Show all of it",
  problems: "Something wrong?",
};
