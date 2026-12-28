import type { EmailFootLink } from "glowyx-ui";

/** Everything here is made up: the office, its people and their work, and the addresses. */
export const text = {
  /** What it tells about. The days stand behind it. */
  title: "Harlow office",
  reason: "You get this once a week because you are in Harlow office on tolmere.example.",
};

/** Whom it is for, by the name that your app calls them. */
export const reader = "Ana";

/** The first day and the last one, or the same day twice for a mail that comes daily. */
export const from = "2027-01-04";
export const to = "2027-01-10";

export interface DigestFigure {
  value: number;
  /** One or two words: on a phone each has a third of the line. */
  label: string;
}
/** Up to three, about all of it. How much waits for the reader stands in the first sentence. */
export const figures: readonly DigestFigure[] = [
  { value: 12, label: "tasks done" },
  { value: 5, label: "new comments" },
  { value: 2, label: "people joined" },
];

export interface DigestThing {
  title: string;
  detail?: string;
  /** The whole address of the thing itself, and not of your start page. */
  href: string;
  /** It can't go on without the reader. These stand first, however you order the list. */
  waits?: boolean;
}
export const things: readonly DigestThing[] = [
  {
    title: "Approve the order for eight chairs",
    detail: "Bilal needs a yes by Wednesday, or the price goes up.",
    href: "https://tolmere.example/harlow/orders/118",
    waits: true,
  },
  {
    title: "Choose a day for the move upstairs",
    detail: "Four of six have answered. The 21st suits most.",
    href: "https://tolmere.example/harlow/polls/9",
    waits: true,
  },
  {
    title: "Read the new visitor rules",
    detail: "One page. They hold from February.",
    href: "https://tolmere.example/harlow/pages/visitors",
    waits: true,
  },
  {
    title: "The meeting room has a new screen",
    detail: "Ines wrote down how to connect to it.",
    href: "https://tolmere.example/harlow/notes/screen",
  },
  {
    title: "The heating on the first floor is mended",
    detail: "It was a valve. Tell Bilal if a room stays cold.",
    href: "https://tolmere.example/harlow/tasks/402",
  },
];

/** Where all of them are, for those that have no room here. */
export const allHref = "https://tolmere.example/harlow";

export interface DigestDate {
  title: string;
  /** "2027-01-12", or with its time "2027-01-12T10:00", as the clocks at that place show it. */
  at: string;
  href?: string;
}
/** What comes next, the earliest first. */
export const dates: readonly DigestDate[] = [
  {
    title: "Meeting of the whole office",
    at: "2027-01-12T10:00",
    href: "https://tolmere.example/harlow/calendar/12",
  },
  {
    title: "Ines is back from leave",
    at: "2027-01-14",
  },
];

/** The one press that makes it come less often, without a password. `null` where it can't. */
export const lessHref: string | null = "https://tolmere.example/mails/monthly?token=c41e7d";
export const unsubscribe = "https://tolmere.example/mails/stop?token=c41e7d";
export const settings = "https://tolmere.example/settings/mails";

/** Your name, and your logo as whole addresses of files. Without `src` the name stands there. */
export interface MailBrand {
  name: string;
  href?: string;
  src?: string;
  /** Another one for mail programs that are dark. */
  srcDark?: string;
  width?: number;
  height?: number;
}
export const brand: MailBrand = { name: "Tolmere", href: "https://tolmere.example/" };

/** Who sends it. In many countries the law asks for an address. */
export const sender: { name: string; address?: string } = {
  name: "Tolmere Ltd",
  address: "4 Quay Row, Harlow",
};

export const links: readonly EmailFootLink[] = [];

/** The language of its days and figures. A server has one of its own, which isn't the reader's. */
export const locale = "en-GB";

/** The words of its parts. */
export const labels = {
  /** The first sentence, from how much waits and how much else there is. */
  summary: (reader: string, waiting: number, others: number) => {
    if (waiting === 0 && others === 0)
      return `${reader}, nothing waits for you, and nothing has changed.`;
    if (waiting === 0) return `${reader}, nothing waits for you. This has changed.`;
    const first = waiting === 1 ? "one thing waits for you." : `${waiting} things wait for you.`;
    return `${reader}, ${first}${others > 0 ? " The rest is good to know." : ""}`;
  },
  waiting: "Waits for you",
  others: "Good to know",
  /** Those that have no room. */
  more: (count: number) => (count === 1 ? "and 1 more" : `and ${count} more`),
  next: "What comes next",
  open: (title: string) => `Open ${title}`,
  often: "Too often?",
  less: "Get it once a month instead",
  unsubscribe: "Unsubscribe",
  settings: "Choose which emails you get",
};
