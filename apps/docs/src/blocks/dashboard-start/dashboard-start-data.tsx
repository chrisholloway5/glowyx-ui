import { CalendarIcon, FileTextIcon, MailIcon, PackageIcon, WrenchIcon } from "lucide-react";
import type { ReactNode } from "react";

/** The parts that load and fail by themselves. */
export type Part = "waiting" | "day" | "recent" | "places" | "figures";

/** The id of one of the `kinds`. */
export type KindId = string;

/** Somebody can't go on without the person who is signed in. */
export interface Waiting {
  id: string;
  kind?: KindId;
  /** The thing itself: "Offer for the harp". */
  title: string;
  /** Who waits, and for what: "Mira asks for your approval". */
  from: string;
  /** Since when: an ISO text with its zone. */
  since: string;
  /** The day by which it has to be done, such as "2026-06-19". */
  due?: string;
  /** The exact place, not a list in which it has to be found. */
  href: string;
  /** What can be done from here. With an `href` it leads there, and without one `onDone` is called. */
  action?: {
    label: string;
    /** The same words with their object, for a screen reader: "Approve the offer for the harp". */
    name: string;
    href?: string;
  };
}

/** Something of today: an appointment, or what is due at an hour. */
export interface Event {
  id: string;
  kind?: KindId;
  title: string;
  /** An ISO text with its zone, or a day such as "2026-06-18" for something without an hour. */
  start: string;
  /** The same. Of days it is the last one, which counts too: many calendars send the day after it. */
  end?: string;
  place?: string;
  href?: string;
}

/** Something that was opened or changed, on any device. */
export interface Recent {
  id: string;
  kind?: KindId;
  name: string;
  /** Where one left off: "The neck is still to be set". */
  note?: string;
  /** When: an ISO text with its zone. */
  at: string;
  href: string;
  /** Deleted meanwhile. It is left out, as its link would lead to an error. */
  isGone?: boolean;
}

export interface Place {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
}

export interface Figure {
  id: string;
  label: string;
  /** `null` is one that nobody knows. */
  value: number | null;
  format?: Intl.NumberFormatOptions;
  /** By how much it has changed: 0.04 is 4 %. */
  change?: number | null;
}

/** The language of the numbers and dates: that of the page. */
export const locale = "en-US";

/** Whose day it is. `undefined` is the visitor's own time zone. */
export const timeZone: string | undefined = "UTC";

/** The clock of the sample stands still. `null` is the real one. */
export const now: string | null = "2026-06-18T08:40:00Z";

/** A word and a sign for each kind of thing, wherever one is listed. */
export const kinds: Record<KindId, { name: string; icon: ReactNode }> = {
  repair: { name: "Repair", icon: <WrenchIcon /> },
  offer: { name: "Offer", icon: <FileTextIcon /> },
  message: { name: "Message", icon: <MailIcon /> },
  order: { name: "Order", icon: <PackageIcon /> },
  visit: { name: "Visit", icon: <CalendarIcon /> },
};

/** What can be begun from the button at the top. One alone is a plain link. */
export const create: readonly { label: string; href: string }[] = [
  { label: "New repair", href: "#new-repair" },
  { label: "New offer", href: "#new-offer" },
  { label: "New customer", href: "#new-customer" },
];

/** A morning at an invented instrument workshop. The order doesn't matter. */
export const waiting: readonly Waiting[] = [
  {
    id: "offer-harp",
    kind: "offer",
    title: "Offer for the harp",
    from: "Mira asks for your approval",
    since: "2026-06-17T15:20:00Z",
    due: "2026-06-18",
    href: "#offer-harp",
    action: { label: "Approve", name: "Approve the offer for the harp" },
  },
  {
    id: "cello-strings",
    kind: "order",
    title: "Strings for the cello",
    from: "The dealer wants to know which set",
    since: "2026-06-15T09:00:00Z",
    due: "2026-06-17",
    href: "#cello-strings",
    action: { label: "Choose a set", name: "Choose a set of strings", href: "#cello-strings-set" },
  },
  {
    id: "violin-date",
    kind: "message",
    title: "Violin of the Adeyemi family",
    from: "They ask whether Saturday is fine to collect it",
    since: "2026-06-18T07:05:00Z",
    href: "#violin-date",
    action: { label: "Answer", name: "Answer the Adeyemi family", href: "#violin-date-answer" },
  },
  {
    id: "clarinet-pads",
    kind: "repair",
    title: "Clarinet with new pads",
    from: "Tomas needs somebody to play it in",
    since: "2026-06-16T13:40:00Z",
    due: "2026-06-19",
    href: "#clarinet-pads",
    action: { label: "I'll do it", name: "I'll do it: play in the clarinet" },
  },
];

/** `null` where no calendar is linked. */
export const day: readonly Event[] | null = [
  {
    id: "opening",
    kind: "order",
    title: "Wood delivery",
    start: "2026-06-18T07:30:00Z",
    end: "2026-06-18T08:00:00Z",
    place: "Back door",
  },
  {
    id: "bench",
    kind: "repair",
    title: "Set the neck of the viola with Jun",
    start: "2026-06-18T08:30:00Z",
    end: "2026-06-18T10:00:00Z",
    place: "Bench 2",
    href: "#viola",
  },
  {
    id: "visit",
    kind: "visit",
    title: "Visit: the music school picks a piano",
    start: "2026-06-18T14:00:00Z",
    end: "2026-06-18T15:00:00Z",
    place: "Showroom",
    href: "#visit",
  },
  {
    id: "parcels",
    kind: "order",
    title: "Last parcels leave",
    start: "2026-06-18T16:30:00Z",
  },
];

/** Where the calendar can be linked, or seen as a whole. `null` for neither. */
export const calendar: { label: string; href: string } | null = {
  label: "Calendar",
  href: "#calendar",
};

/** The last one first, whatever the order here. Four are shown. */
export const recent: readonly Recent[] = [
  {
    id: "viola",
    kind: "repair",
    name: "Viola, broken neck",
    note: "The neck is glued, and has to be set",
    at: "2026-06-17T16:45:00Z",
    href: "#viola",
  },
  {
    id: "accordion",
    kind: "repair",
    name: "Accordion with a stuck key",
    note: "Opened, reeds not checked yet",
    at: "2026-06-17T14:10:00Z",
    href: "#accordion",
  },
  {
    id: "school-offer",
    kind: "offer",
    name: "Three pianos for the music school",
    note: "A draft without prices",
    at: "2026-06-16T11:30:00Z",
    href: "#school-offer",
  },
  {
    id: "felt",
    kind: "order",
    name: "Felt and glue for July",
    at: "2026-06-15T08:20:00Z",
    href: "#felt",
  },
];

/** Stands in the place of `recent` as long as there is nothing: the first day of a new person. */
export const firstSteps: readonly { label: string; text: string; href: string }[] = [
  {
    label: "Look at a finished repair",
    text: "It shows what we write down, and when",
    href: "#finished",
  },
  {
    label: "Link your calendar",
    text: "Your visits then stand on this page",
    href: "#calendar",
  },
  { label: "Meet the workshop", text: "Who does what, and at which bench", href: "#people" },
];

/** Every place that can be pinned. */
export const places: readonly Place[] = [
  { id: "repairs", label: "Open repairs", href: "#repairs" },
  { id: "customers", label: "Customers", href: "#customers" },
  { id: "stock", label: "Strings and parts", href: "#stock" },
  { id: "prices", label: "Price list", href: "#prices" },
  { id: "benches", label: "Bench plan", href: "#benches" },
  { id: "loans", label: "Instruments on loan", href: "#loans" },
  { id: "offers", label: "Offers", href: "#offers" },
  { id: "suppliers", label: "Suppliers", href: "#suppliers" },
];

/** The ids of those that are pinned at first, in their order. */
export const pins: readonly string[] = [
  "repairs",
  "stock",
  "prices",
  "customers",
  "benches",
  "loans",
];

/** Those that the person chose. Three are enough here. */
export const figures: readonly Figure[] = [
  { id: "finished", label: "Repairs finished", value: 11, change: 0.1 },
  { id: "days", label: "Days on the bench", value: 6.5, change: -0.133 },
  {
    id: "open",
    label: "Offers not answered",
    value: 2140,
    format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
    change: 0,
  },
];

/** The page with all figures. `null` for none. */
export const dashboard: { label: string; href: string } | null = {
  label: "All figures",
  href: "#figures",
};

/** One word from the house. `null` for none. Whoever closes it doesn't see it again until its id is another. */
export const notice: {
  id: string;
  title: string;
  text: string;
  link?: { label: string; href: string };
} | null = {
  id: "summer",
  title: "The workshop is closed from 6 to 17 July",
  text: "Give no dates in these two weeks.",
  link: { label: "The summer plan", href: "#summer" },
};

export const labels = {
  /** The heading until the visitor's day is known, where the server doesn't know it. */
  today: "Today",
  /** Below the heading, once both lists are there. Without a calendar `ahead` is `null`. */
  summary: (waiting: number, ahead: number | null) => {
    const who =
      waiting === 0
        ? "Nobody waits for you"
        : waiting === 1
          ? "1 thing waits for you"
          : `${waiting} things wait for you`;
    if (ahead === null) return `${who}.`;
    if (ahead === 0) return `${who}, and nothing more is planned today.`;
    return `${who}, and ${ahead === 1 ? "1 appointment is" : `${ahead} appointments are`} still to come.`;
  },
  create: "New",

  waiting: "Waiting for you",
  open: (count: number) => `${count} open`,
  nobodyWaits: "Nobody waits for you",
  moreWaiting: (count: number) => `Show ${count} more`,
  due: {
    past: (day: string) => `Was due ${day}`,
    today: "Due today",
    tomorrow: "Due tomorrow",
    later: (day: string) => `Due ${day}`,
  },
  done: "Done",
  undo: "Undo",
  undoOf: (title: string) => `Undo: ${title}`,
  /** Said to a screen reader once a row is done. */
  left: (count: number) =>
    count === 0 ? "Done. Nobody waits for you now." : `Done. ${count} still open.`,
  back: "It is open again.",
  /** Without an answer nobody knows what has changed, so it claims nothing. */
  notDone: "That didn't work. Try again.",
  notUndone: "It could not be taken back.",

  day: "Your day",
  nothingToday: "Nothing is planned for today",
  noCalendar: "No calendar is linked, so your appointments don't show here.",
  allDay: "All day",
  /** For what runs at this moment, and to a screen reader for what is over. */
  running: "Now",
  over: "Over",
  until: (time: string) => `until ${time}`,

  recent: "Go on where you were",
  begin: "Good places to begin",

  places: "Shortcuts",
  change: "Change",
  finish: "Finish",
  noPlaces: "Nothing is pinned yet.",
  pin: "Pin",
  pinOf: (place: string) => `Pin ${place}`,
  earlier: (place: string) => `Move ${place} up`,
  later: (place: string) => `Move ${place} down`,
  moved: (place: string, at: number, count: number) => `${place} is ${at} of ${count}.`,

  figures: "This week",
  comparedWith: "Beside the week before",
  noFigure: "No figure",

  close: "Close",
  loading: "Loading",
  failed: "Could not be loaded",
  retry: "Try again",
};
