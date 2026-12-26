export type Urgency = "now" | "today" | "soon";

export interface Attention {
  id: string;
  /** What is wrong, in one sentence that needs no other: "Hire 2304 leaves at 10:00 and isn't paid". */
  title: string;
  /** A second line, such as whom it concerns. */
  detail?: string;
  /** When it came up: an ISO text with its zone. A later time makes it a new one, also after it was handled. */
  since: string;
  urgency: Urgency;
  /** The place where all about it stands. It makes the sentence a link. */
  href?: string;
  /** The next step. With an `href` it leads there, and without one `onAct` is called. */
  action?: {
    label: string;
    /** The same words with their object, for a screen reader: "Send a reminder about bike 14". */
    name: string;
    href?: string;
  };
  /** Why whoever is signed in can't do the next step, in its place: "Only Ines can approve refunds". */
  blocked?: string;
  /** Where the same is wrong with several things, one row for all of them and here the things. */
  objects?: readonly { label: string; href?: string }[];
}

/** A time to be reminded at: so many hours from now, or a day at an hour. */
export type Later = { id: string; label: string } & (
  | { hours: number }
  /** `day` counts from today, and `weekday` is the next one, 0 for Sunday. */
  | { day: number; at: string }
  | { weekday: number; at: string }
);

/** The language of the times: that of the page. */
export const locale = "en-US";

/** Whose hours "Tomorrow at 8" means. `undefined` is the visitor's own time zone. */
export const timeZone: string | undefined = "UTC";

/** The clock of the sample stands still. `null` is the real one. */
export const now: string | null = "2026-06-18T08:40:00Z";

/** When the list was last asked for. It stands there when nothing is left. */
export const checkedAt: string | null = "2026-06-18T08:39:00Z";

export const text = {
  title: "Needs you now",
};

/** The page with every one of them. `null` for none. */
export const all: { label: string; href: string } | null = {
  label: "All open tasks",
  href: "#open-tasks",
};

/** A morning at an invented bicycle hire. The order doesn't matter: urgency comes first, then the oldest. */
export const items: readonly Attention[] = [
  {
    id: "hire-2304",
    title: "Hire 2304 leaves at 10:00, and its payment failed",
    detail: "Six bikes for the Moreau family",
    since: "2026-06-18T07:52:00Z",
    urgency: "now",
    href: "#hire-2304",
    action: { label: "Ask for another card", name: "Ask for another card for hire 2304" },
  },
  {
    id: "bike-14",
    title: "Bike 14 was due back yesterday at 18:00",
    detail: "Nobody answers the phone",
    since: "2026-06-17T18:00:00Z",
    urgency: "now",
    href: "#bike-14",
    action: { label: "Send a reminder", name: "Send a reminder about bike 14" },
  },
  {
    id: "batteries",
    title: "4 bikes report a low battery",
    since: "2026-06-18T05:10:00Z",
    urgency: "today",
    objects: [
      { label: "Bike 7", href: "#bike-7" },
      { label: "Bike 19", href: "#bike-19" },
      { label: "Bike 23", href: "#bike-23" },
      { label: "Bike 31", href: "#bike-31" },
    ],
    action: { label: "Put on charge", name: "Put on charge: 4 bikes" },
  },
  {
    id: "workshop",
    title: "The workshop is full until Friday, and 3 repairs have no place",
    since: "2026-06-17T15:20:00Z",
    urgency: "today",
    href: "#workshop",
    action: { label: "See the plan", name: "See the plan of the workshop", href: "#workshop-plan" },
  },
  {
    id: "refund-88",
    title: "A refund of €38 waits for approval",
    detail: "Hire 2271, rain for two days",
    since: "2026-06-16T11:05:00Z",
    urgency: "soon",
    href: "#refund-88",
    blocked: "Only Ines can approve refunds",
  },
  {
    id: "reviews",
    title: "2 reviews have no answer yet",
    since: "2026-06-17T20:41:00Z",
    urgency: "soon",
    action: { label: "Answer", name: "Answer the 2 reviews", href: "#reviews" },
  },
  {
    id: "insurance",
    title: "The insurance of 12 bikes ends on June 30",
    since: "2026-06-18T06:00:00Z",
    urgency: "soon",
    href: "#insurance",
    action: { label: "Ask for an offer", name: "Ask for an offer for the insurance" },
  },
];

/** For how long a row can be put off. An empty list takes the choice away. */
export const later: readonly Later[] = [
  { id: "hour", label: "In an hour", hours: 1 },
  { id: "tomorrow", label: "Tomorrow at 8", day: 1, at: "08:00" },
  { id: "monday", label: "Monday at 8", weekday: 1, at: "08:00" },
];

/** The words of its rows and states. The functions put a name or a number into a sentence. */
export const labels = {
  urgency: { now: "Now", today: "Today", soon: "Soon" },
  /** Beside the title, for a screen reader. */
  open: (count: number) => `${count} open`,
  more: (count: number) => `${count} more`,
  /** Rows that came while the list was there. */
  fresh: (count: number) => `${count} new`,
  freshSaid: (count: number) =>
    count === 1 ? "1 new thing needs you" : `${count} new things need you`,
  objects: (count: number) => `Show all ${count}`,
  /** The menu of a row, by its sentence. */
  options: (title: string) => `More for: ${title}`,
  remind: "Remind me",
  dismiss: "Not a problem",
  /** In place of the urgency, once a row is handled. */
  over: { act: "Done", later: "Put off", dismiss: "No problem", gone: "Done" },
  postponed: (time: string) => `Until ${time}`,
  /** Somebody else was quicker. */
  gone: "By somebody else",
  undo: "Undo",
  undoOf: (title: string) => `Undo: ${title}`,
  handled: (count: number) => `You handled ${count}`,
  /** Said when a row is handled. */
  left: (done: string, count: number) =>
    count === 0 ? `${done}. Nothing is left` : `${done}. ${count} left`,
  back: "Back in the list",
  /** Without an answer nobody knows what has changed, so it claims nothing. */
  failed: "That didn't work. Try again.",
  notUndone: "It couldn't be taken back.",
  nothing: "Nothing needs you",
  checked: (time: string) => `Checked at ${time}`,
  loading: "Loading",
  loaded: "The list is there",
  notChecked: "Nobody knows what needs you: the list could not be loaded",
  /** Over the rows from before, when a newer list could not be loaded. */
  old: (time: string | null) =>
    time ? `This list is from ${time}. A newer one could not be loaded.` : "This list may be old.",
  retry: "Try again",
};
