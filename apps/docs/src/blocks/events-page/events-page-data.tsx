import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";
import type { EventEntry } from "./events-page-dates";

export type { EventChange, EventEntry } from "./events-page-dates";

export const text = {
  title: "What’s on in Brindlemoor",
  description: "Concerts, markets, courses and the council, all in one list.",
};

/** The place's own clock. Every time of an event is by it, wherever somebody reads the page. */
export const timeZone = "Europe/London";

/** The language of the days, the times and the prices. */
export const locale = "en-GB";
export const currency = "GBP";

/** A moment that stands still, so that our sample always has something on. Delete it, and today is today. */
export const at: string | null = "2027-03-12T15:10:00Z";

/** The colours are those of the charts, and the word stands beside each. */
export const kinds: readonly { id: string; label: string; tone: 1 | 2 | 3 | 4 | 5 }[] = [
  { id: "music", label: "Music", tone: 1 },
  { id: "stage", label: "Stage and film", tone: 4 },
  { id: "making", label: "Making and mending", tone: 2 },
  { id: "market", label: "Markets", tone: 3 },
  { id: "town", label: "Town and talks", tone: 5 },
];

/** What people have to know before they come. Each is a filter as soon as one event has it. */
export const access: readonly { id: string; label: string }[] = [
  { id: "step-free", label: "Step-free" },
  { id: "captions", label: "Captions" },
  { id: "signed", label: "Sign language" },
];

/** The address of all of them as a calendar, which a phone subscribes to. */
export const feed: string | null = "webcal://brindlemoor.example/events.ics";

/** Which one stands large on top, by its `id`, and its picture. */
export const featured: { id: string; picture?: ReactNode; description?: string } | null = {
  id: "lanterns",
  picture: (
    <SamplePicture scene="harbour" light="dusk" label="Boats at the quay in the last light" />
  ),
  description:
    "Four hundred paper lights go down the river at dusk. Bring one, or fold one with us from three o’clock.",
};

/** In any order. One that repeats stands here once, with its rule. */
export const events: readonly EventEntry[] = [
  {
    id: "lanterns",
    title: "Night of Lanterns",
    href: "#lanterns",
    kind: "town",
    start: "2027-03-20T18:00",
    end: "2027-03-20T22:30",
    place: "Weir Meadow",
    price: 0,
    priceNote: "No ticket needed",
    access: ["step-free", "signed"],
  },
  {
    id: "wheel",
    title: "Open pottery wheel",
    href: "#wheel",
    kind: "making",
    start: "2027-03-12T14:00",
    end: "2027-03-12T17:00",
    place: "Kiln House",
    price: 6,
    priceNote: "Pay at the door",
    access: ["step-free"],
  },
  {
    id: "brass",
    title: "Estuary Brass plays the tides",
    href: "#brass",
    kind: "music",
    start: "2027-03-12T19:30",
    end: "2027-03-12T21:45",
    place: "Corn Exchange",
    priceFrom: 14,
    left: 9,
    access: ["step-free"],
    book: "#book-brass",
  },
  {
    id: "lamp-room",
    title: "The Lamp Room, late showing",
    href: "#lamp-room",
    kind: "stage",
    start: "2027-03-13T00:30",
    end: "2027-03-13T02:10",
    place: "Little Picture House",
    price: 7.5,
    access: ["captions"],
    book: "#book-lamp-room",
  },
  {
    id: "repair",
    title: "Repair café",
    href: "#repair",
    kind: "making",
    start: "2027-01-09T10:00",
    end: "2027-01-09T13:00",
    place: "Old Fire Station",
    price: 0,
    priceNote: "No ticket needed",
    access: ["step-free"],
    rule: { frequency: "weekly", interval: 1 },
    except: ["2027-03-27"],
  },
  {
    id: "swimming",
    title: "Swimming for grown-up beginners",
    href: "#swimming",
    kind: "making",
    start: "2027-02-01T18:30",
    end: "2027-02-01T19:15",
    place: "Millpond Baths",
    price: 8,
    access: ["step-free"],
    rule: { frequency: "weekly", interval: 1, count: 12 },
    book: "#book-swimming",
    waitlist: "#wait-swimming",
    dates: { "2027-03-15": { full: true }, "2027-03-22": { left: 2 } },
  },
  {
    id: "council",
    title: "The town council meets",
    href: "#council",
    kind: "town",
    start: "2027-01-19T19:00",
    end: "2027-01-19T21:00",
    place: "Town Hall",
    price: 0,
    priceNote: "Open to everybody",
    access: ["step-free", "captions", "signed"],
    rule: { frequency: "monthly", interval: 1, nth: { week: 3, weekday: 2 } },
  },
  {
    id: "warden",
    title: "Ask the tree warden",
    href: "#warden",
    kind: "town",
    start: "2027-03-17T18:00",
    end: "2027-03-17T19:00",
    place: "On the net",
    online: true,
    price: 0,
    access: ["captions"],
    book: "#join-warden",
  },
  {
    id: "bridge",
    title: "Who built the crooked bridge?",
    href: "#bridge",
    kind: "town",
    start: "2027-03-17T19:30",
    end: "2027-03-17T20:45",
    place: "Library",
    price: 4,
    cancelled: true,
    note: "The speaker is ill. A new date follows.",
  },
  {
    id: "market",
    title: "Farmers’ market",
    href: "#market",
    kind: "market",
    start: "2027-01-07T08:00",
    end: "2027-01-07T13:00",
    place: "Market Square",
    price: 0,
    access: ["step-free"],
    rule: { frequency: "weekly", interval: 1 },
  },
  {
    id: "choir",
    title: "Sing with the river choir",
    href: "#choir",
    kind: "music",
    start: "2027-03-18T19:00",
    end: "2027-03-18T20:30",
    place: "Town Hall",
    moved: "Moved from the Library to the Town Hall",
    price: 0,
    priceNote: "No ticket needed",
    access: ["step-free"],
  },
  {
    id: "seeds",
    title: "Seed and flower fair",
    href: "#seeds",
    kind: "market",
    start: "2027-03-19",
    end: "2027-03-21",
    place: "Weir Meadow",
    price: 4,
    access: ["step-free"],
    book: "#book-seeds",
  },
  {
    id: "ball",
    title: "Spring ball with the Tin Swallows",
    href: "#ball",
    kind: "music",
    start: "2027-03-26T20:00",
    end: "2027-03-27T01:00",
    place: "Corn Exchange",
    priceFrom: 22,
    onSale: "2027-03-15",
    access: ["step-free"],
    book: "#book-ball",
  },
];

export const labels = {
  /** The chips above the list. */
  quick: "Quick choice",
  today: "Today",
  weekend: "This weekend",
  free: "Free",
  tomorrow: "Tomorrow",
  /** The calendar, the row of days on a phone, and what is said of each day in them. */
  calendar: "Go to a day",
  events: "Events",
  /** The other words of the calendar and of the row of days. */
  days: {
    today: "Today",
    selected: "chosen",
    unavailable: "not to be chosen",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousDays: "Previous days",
    nextDays: "Next days",
    backTo: (date: string) => `Back to ${date}`,
  },
  filters: "Filters",
  /** On the button of a phone, with how many are set. */
  filtersSet: (count: number) => (count > 0 ? `Filters (${count})` : "Filters"),
  kind: "Kind",
  place: "Place",
  anyPlace: "Any place",
  access: "What I need",
  clear: "Clear all",
  show: (count: number) => (count === 1 ? "Show 1 event" : `Show ${count} events`),
  close: "Close",
  /** How the list is made up. */
  order: "Order of the list",
  byDay: "By day",
  byEvent: "By event",
  past: "Past events",
  coming: "Back to what is coming",
  pastTitle: "What was on",
  backToToday: "Back to today",
  /** What was counted, up to the last day in the list. Cancelled ones aren't in it. */
  count: (count: number, until: string) =>
    `${count === 1 ? "1 event" : `${count} events`} up to ${until}`,
  countOn: (count: number) => (count === 1 ? "1 event" : `${count} events`),
  /** A day on which nothing is, and the next one with something. */
  nothingOn: (day: string, next: string | null) =>
    next ? `Nothing on ${day}. The next is on ${next}.` : `Nothing on ${day}.`,
  none: "Nothing fits this choice",
  noneHint: "Take something off, or look at everything that is coming.",
  noneYet: "Nothing is planned yet",
  noneYetHint: "The next dates will stand here.",
  noPast: "Nothing in the last months",
  more: "Show more days",
  /** The start and the end. */
  time: (start: string, end: string) => `${start} to ${end}`,
  allDay: "All day",
  /** What has begun, with the time or the day of its end. */
  running: (until: string | null) => (until ? `On now, until ${until}` : "On now"),
  until: (day: string) => `Until ${day}`,
  /** Under a day, before what began on a day above. */
  still: "Still on",
  /** For half past midnight, which stands under the evening before. */
  night: (day: string) => `In the night to ${day}`,
  cancelled: "Cancelled",
  full: "Full",
  left: (count: number) => (count === 1 ? "1 place left" : `${count} places left`),
  onSale: (day: string) => `Places from ${day}`,
  freePrice: "Free",
  priceFrom: (price: string) => `From ${price}`,
  book: "Book",
  join: "Join",
  waitlist: "Waiting list",
  /** The names of these links to a screen reader. */
  linkFor: (action: string, title: string, when: string) => `${action}: ${title}, ${when}`,
  dates: (count: number) => (count === 1 ? "1 date" : `${count} dates`),
  moreDates: (count: number) => (count === 1 ? "and 1 more" : `and ${count} more`),
  feed: "All events in your calendar",
  next: "Don’t miss",
  details: "More about it",
  loading: "Loading the events",
  failed: "The events can’t be loaded",
  failedHint: "It isn’t you. Try once more, or come back a little later.",
  retry: "Try again",
};
