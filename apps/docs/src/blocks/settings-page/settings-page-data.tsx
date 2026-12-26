export type Value = string | number | boolean | readonly string[] | null;
export type Values = Readonly<Record<string, Value>>;

export interface Option {
  value: string;
  label: string;
  /** A dot in this colour before the words. */
  color?: string;
}

export type Setting = {
  /** Its name in `values`. */
  name: string;
  label: string;
  /** What it does, in a sentence. */
  description?: string;
  /** Why whoever is signed in can't change it: "Only the owner can change the address". */
  locked?: string;
} & (
  | {
      kind: "text" | "email" | "url" | "tel";
      /** What is said when nothing stands there. Left out, it may be empty. */
      required?: string;
      /** What is said when the browser finds that it is no address, or that it doesn't fit `pattern`. */
      wrong?: string;
      pattern?: string;
      /** Stands before it and belongs to it: "book.example.com/". */
      prefix?: string;
      autoComplete?: string;
      maxLength?: number;
    }
  | { kind: "area"; maxLength?: number }
  | { kind: "number"; min?: number; max?: number; format?: Intl.NumberFormatOptions }
  /** `after` is the name of the time that has to come before it. */
  | { kind: "time"; after?: string }
  | { kind: "switch" }
  | { kind: "select"; options: readonly Option[] }
  /** One of a few that all show. */
  | { kind: "choice"; options: readonly Option[] }
  /** Several of a few. */
  | { kind: "several"; options: readonly Option[] }
);

export interface SettingsSection {
  /** Also the end of its address: "/settings#hours". */
  id: string;
  title: string;
  /** Two lines at most: what it is good for. */
  text: string;
  settings: readonly Setting[];
}

/** The language of the numbers and times: that of the page. */
export const locale = "en-US";

export const text = {
  title: "Settings",
  description: "Everything about your booking page. Nothing counts before you save it.",
};

/** The settings of an invented studio that takes bookings. */
export const sections: readonly SettingsSection[] = [
  {
    id: "page",
    title: "Your page",
    text: "What people see before they book.",
    settings: [
      {
        name: "name",
        kind: "text",
        label: "Name",
        required: "Enter a name. It stands at the top of your page.",
        autoComplete: "organization",
        maxLength: 60,
      },
      {
        name: "address",
        kind: "text",
        label: "Address of the page",
        prefix: "book.example.com/",
        required: "Enter an address.",
        wrong: "Use small letters, digits and hyphens.",
        pattern: "[a-z0-9]+(-[a-z0-9]+)*",
        description: "Old links lead to the new address for a year.",
      },
      {
        name: "welcome",
        kind: "area",
        label: "Welcome",
        maxLength: 240,
        description: "One or two sentences below the name.",
      },
    ],
  },
  {
    id: "hours",
    title: "Hours",
    text: "When you can be booked. Holidays go into your calendar.",
    settings: [
      {
        name: "days",
        kind: "several",
        label: "Days",
        options: [
          { value: "mon", label: "Mon" },
          { value: "tue", label: "Tue" },
          { value: "wed", label: "Wed" },
          { value: "thu", label: "Thu" },
          { value: "fri", label: "Fri" },
          { value: "sat", label: "Sat" },
          { value: "sun", label: "Sun" },
        ],
      },
      { name: "opens", kind: "time", label: "From" },
      { name: "closes", kind: "time", label: "Until", after: "opens" },
      {
        name: "notice",
        kind: "select",
        label: "Latest booking",
        description: "So that nobody stands at the door before you know.",
        options: [
          { value: "0", label: "Right up to the start" },
          { value: "2", label: "2 hours before" },
          { value: "24", label: "The day before" },
          { value: "72", label: "3 days before" },
        ],
      },
      {
        name: "pause",
        kind: "number",
        label: "Pause between two bookings",
        min: 0,
        max: 120,
        format: { style: "unit", unit: "minute", unitDisplay: "long" },
      },
    ],
  },
  {
    id: "notices",
    title: "Notices",
    text: "Who hears of a booking, and when.",
    settings: [
      {
        name: "email",
        kind: "email",
        label: "Email",
        required: "Enter an address, or nobody hears of a booking.",
        wrong: "Enter an address such as name@example.com.",
        autoComplete: "email",
      },
      { name: "onBooking", kind: "switch", label: "A new booking" },
      { name: "onCancel", kind: "switch", label: "A booking that was cancelled" },
      {
        name: "remind",
        kind: "switch",
        label: "Remind the guests",
        description: "They get a message the day before.",
      },
    ],
  },
  {
    id: "look",
    title: "Look",
    text: "The buttons and links of your page take this colour.",
    settings: [
      {
        name: "color",
        kind: "choice",
        label: "Colour",
        options: [
          { value: "blue", label: "Blue", color: "oklch(0.55 0.2 260)" },
          { value: "green", label: "Green", color: "oklch(0.55 0.13 155)" },
          { value: "plum", label: "Plum", color: "oklch(0.5 0.16 330)" },
          { value: "brick", label: "Brick", color: "oklch(0.55 0.16 35)" },
        ],
      },
      { name: "logo", kind: "switch", label: "Show the logo beside the name" },
    ],
  },
  {
    id: "account",
    title: "Account",
    text: "Whose page it is, and how it ends.",
    settings: [
      {
        name: "owner",
        kind: "text",
        label: "Owner",
        locked: "Ask us if the page is to belong to somebody else.",
      },
    ],
  },
];

/** What is saved now. Hand in a new object when somebody else has saved, and the page takes it in. */
export const values: Values = {
  name: "Studio Lindqvist",
  address: "lindqvist",
  welcome: "Portraits by daylight, in an old printing house by the river.",
  days: ["tue", "wed", "thu", "fri"],
  opens: "09:30",
  closes: "17:00",
  notice: "24",
  pause: 15,
  email: "studio@example.com",
  onBooking: true,
  onCancel: true,
  remind: false,
  color: "green",
  logo: true,
  owner: "Sana Lindqvist",
};

/** Who saved last: hand it in anew together with `values`. `null` where that isn't known. */
export const changedBy: { name: string; when: string } | null = {
  name: "Jun",
  when: "3 days ago",
};

/** At the end of the last section. `null` for none, and for whoever may not. */
export const danger: {
  title: string;
  text: string;
  button: string;
  question: string;
  /** What is lost, in the question. */
  loss: string;
  /** Has to be typed before the button works. Left out, one press is enough. */
  word?: string;
} | null = {
  title: "Delete the page",
  text: "Your page goes offline, and its address is free for others.",
  button: "Delete the page",
  question: "Delete the page for good?",
  loss: "14 bookings are still to come. Their guests get a message, and the page can't be brought back.",
  word: "lindqvist",
};

export const labels = {
  onThisPage: "On this page",
  /** In the list of sections, to a screen reader. */
  changed: "changed",
  /** At a section. */
  changesHere: (count: number) => (count === 1 ? "1 change" : `${count} changes`),
  /** In the bar. `where` is the names of the sections, or `null` when they are more than two. */
  changes: (count: number, where: string | null, sections: number) =>
    `${count === 1 ? "1 change" : `${count} changes`} in ${where ?? `${sections} sections`}`,
  save: "Save",
  discard: "Discard",
  saved: "Saved",
  failed: "Nothing was saved. Try again.",
  /** After too many tries. */
  wait: "Nothing was saved. Wait a moment and try again.",
  invalid: (count: number) =>
    count === 1 ? "1 field needs a look" : `${count} fields need a look`,
  show: "Show",
  discardTitle: "Discard your changes?",
  discardText: "Everything goes back to how it was last saved.",
  leaveTitle: "Save before you leave?",
  leaveText: "Your changes on this page are lost if you don't.",
  keep: "Keep editing",

  lastSaved: (name: string, when: string) => `Last saved by ${name}, ${when}`,
  /** After a save on this page, until `changedBy` tells of somebody later. */
  lastSavedByYou: "Last saved by you",
  /** Somebody else has saved while this page was open. `name` is `null` where that isn't known. */
  meanwhile: (name: string | null, settings: string) =>
    `${name ?? "Somebody else"} has saved this meanwhile: ${settings}. What you haven't touched is up to date.`,
  /** At a setting that both have changed. */
  clash: (name: string | null, theirs: string) =>
    `${name ?? "Somebody else"} has saved “${theirs}” here. If you save, yours counts.`,
  takeTheirs: "Take theirs",
  gotIt: "Got it",
  on: "On",
  off: "Off",
  nothing: "nothing",

  /** The words of a time that can't be used. */
  time: {
    incomplete: () => "Enter the hour and the minutes.",
    tooEarly: (time: string) => `Enter ${time} or later.`,
    /** Said of a part that is still empty, and the button that empties all of them. */
    empty: "Empty",
    clear: "Clear",
  },
  less: "Less",
  more: "More",

  cancel: "Cancel",
  /** Above the field in which a word has to be typed. */
  type: (word: string) => `Type ${word} to go on`,
  notDeleted: "That didn't work, and nothing was deleted.",
  /** Without an answer nobody knows. */
  noAnswer: "No answer came, so it may be deleted or not. Try again.",
  loading: "Loading your settings",
  notLoaded: "Your settings could not be loaded",
  retry: "Try again",
};
