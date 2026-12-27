import type {
  PreferenceMatrixColumn,
  PreferenceMatrixGroup,
  PreferenceMatrixValue,
  TimeRange,
  Weekday,
} from "glowyx-ui";
import { BellIcon, MailIcon, SmartphoneIcon } from "lucide-react";
import { inside, site } from "@/content/site";

/** When it is quiet, and when the daily summary goes out. The times stay while a switch is off. */
export interface NotificationTimes {
  isQuiet: boolean;
  /** To 24, such as "22:00". The end may be on the next day. */
  quiet: TimeRange | null;
  /** Whether Saturday and Sunday are quiet from morning to night. */
  isQuietAtWeekends: boolean;
  hasSummary: boolean;
  summaryAt: string | null;
  /** 0 is Sunday. */
  summaryDays: readonly Weekday[];
}

export interface Notifications {
  /** What is on: by the id of a row, then by the id of a way. */
  on: PreferenceMatrixValue;
  /** The moment until which everything waits, or `null`. */
  pausedUntil: string | null;
  times: NotificationTimes;
  /** When a tick was changed last, a moment. */
  changedAt?: string;
}

/** What is on for somebody who has never chosen. */
export const notifications: Notifications = {
  on: {
    waits: { app: true, mail: true, phone: true },
    back: { app: true },
    late: { app: true, mail: true },
    lost: { app: true, mail: true, phone: true },
    joined: { app: true },
    asks: { app: true, mail: true },
    "sign-in": { app: true, mail: true, phone: true },
    bill: { mail: true },
    features: { app: true },
  },
  pausedUntil: null,
  times: {
    isQuiet: true,
    quiet: { start: "20:00", end: "07:00" },
    isQuietAtWeekends: false,
    hasSummary: false,
    summaryAt: "08:30",
    summaryDays: [1, 2, 3, 4, 5],
  },
};

/** The ways in which news comes. One that isn't set up is `disabled`, with a `reason` that says what to do. */
export const ways: readonly PreferenceMatrixColumn[] = [
  { id: "app", label: "In the app", icon: <BellIcon aria-hidden="true" /> },
  { id: "mail", label: "Mail", icon: <MailIcon aria-hidden="true" /> },
  { id: "phone", label: "Phone", icon: <SmartphoneIcon aria-hidden="true" /> },
];

/**
 * What there is to be told about. The `id` of a row is its address too: a mail that leads to
 * "/settings/notifications#late" puts people on that row.
 */
export const groups: readonly PreferenceMatrixGroup[] = [
  {
    id: "mine",
    label: "My keys",
    rows: [
      { id: "waits", label: "Somebody waits for a key that I have" },
      { id: "back", label: "A key that I want is back" },
      { id: "late", label: "I am late with a key", description: "On the evening of the day" },
    ],
  },
  {
    id: "place",
    label: "The place",
    rows: [
      { id: "lost", label: "A key is lost" },
      { id: "joined", label: "Somebody joins" },
      { id: "asks", label: "Somebody asks to join", description: "For owners and admins" },
    ],
  },
  {
    id: "account",
    label: "My account",
    rows: [
      { id: "sign-in", label: "A new sign-in", description: "From a device we don’t know" },
      {
        id: "bill",
        label: "A bill, or a payment that failed",
        description: "For owners and bookkeeping",
        without: ["app", "phone"],
      },
    ],
  },
  {
    id: "news",
    label: `News from ${site.name}`,
    rows: [{ id: "features", label: "What is new", without: ["phone"] }],
  },
];

/** What is always on and nobody can turn off, with the reason. It isn't left out, or people look for it. */
export const locks: readonly { row: string; way: string; reason: string }[] = [
  {
    row: "sign-in",
    way: "mail",
    reason: "Always on, so that nobody gets into your account unnoticed.",
  },
  { row: "bill", way: "mail", reason: "Always on. The law asks for it." },
];

/** For how long everything can wait. Your server works out until when, on the clock of whoever asked. */
export const pauses = [
  { id: "hour", label: "For an hour" },
  { id: "tomorrow", label: "Until tomorrow at 9:00" },
  { id: "monday", label: "Until Monday at 9:00" },
];

export const address = site.email;
/** Where the address is changed. */
export const addressHref = `${inside.profile.href}#email`;

/** The language of the dates, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;
/** The time it is, for a page that stands still. Here the clock counts. */
export const now = undefined;

export const labels = {
  pause: "Pause everything",
  pauseText: "Nothing reaches you for a while. What you have ticked below stays as it is.",
  paused: (day: string, time: string) => `Paused until ${day} at ${time}`,
  pausedText: "What you have ticked below stays as it is. What can’t be turned off still comes.",
  /** Your server has paused it and didn't say until when. */
  pausedUnknown: "It is paused. Load the page again to see until when.",
  goOn: "Go on now",
  wentOn: "Everything comes as before.",

  matrix: "What we tell you, and where",
  matrixText: "Each tick is saved at once.",
  /** The name of a tick, for a screen reader. */
  tick: (way: string, row: string) => `${way}: ${row}`,
  allOf: (way: string) => `${way}: all`,
  /** What a tick over a whole way will do. */
  changes: (count: number) => (count === 1 ? "Changes 1 tick" : `Changes ${count} ticks`),
  notAvailable: "Not available",
  /** Over the ticks for a whole way, on a phone. */
  all: "All",
  /** In the row, when your server gives no reason of its own. */
  notSaved: "That wasn’t saved. Try again.",
  /** Below the table, after a tick for a whole way. */
  manyNotSaved: (count: number) => `${count} ticks weren’t saved, and are back. Try again.`,
  changed: (when: string, by: string | undefined) => `Last changed ${when}${by ? ` by ${by}` : ""}`,
  you: "you",
  mailGoesTo: "Mail goes to",
  changeAddress: "Change the address",
  bounced: (address: string, day: string) =>
    `Mail to ${address} has been coming back since ${day}. What you tick for mail doesn’t reach you.`,
  mendAddress: "Mend the address",

  browser: "In this browser",
  browserText: `A note on your screen when somebody needs you, also while ${site.name} is in the background.`,
  browserOn: "Turned on. To turn it off, use the settings of your browser.",
  browserAsk: "Turn it on",
  browserWhy: "Your browser will ask you now",
  browserWhyText: "Choose “Allow” there. It asks only once, so take “Not now” if you aren’t sure.",
  browserAllow: "Go on",
  browserLater: "Not now",
  browserBlocked: "Your browser doesn’t let us do that at the moment.",
  browserHelp: "What to do",
  browserClose: "Close",

  times: "Quiet hours and summary",
  timesText: "What comes in quiet hours waits in the app, without a sound.",
  quiet: "Quiet hours",
  quietText: "No mail, and nothing on your phone.",
  quietTimes: "Every day",
  quietFrom: "From",
  quietTo: "To",
  nextDay: "ends the next day",
  chooseQuiet: (side: "start" | "end") =>
    side === "start" ? "Choose the start" : "Choose the end",
  noQuiet: "Enter when it begins and when it ends.",
  weekends: "Saturday and Sunday as well",
  weekendsText: "From morning to night.",
  summary: "Daily summary",
  summaryText: "One mail with what you have missed. Nothing missed, no mail.",
  summaryAt: "At",
  noSummaryAt: "Enter a time.",
  summaryDays: "On",
  noSummaryDays: "Choose one day at least.",

  /** The words of the form with the times. */
  form: {
    save: "Save times",
    saved: "Saved",
    nothing: "Nothing has changed",
    failed: "No answer came, so it may not be saved. Try again.",
    leaveTitle: "Leave without saving?",
    leaveText: "Your new times are lost if you do.",
    stay: "Stay here",
    leave: "Leave",
  },
  /** What a screen reader hears before an error and a warning, since it can't see the signs. */
  error: "Error:",
  warning: "Warning:",
  offline: "No answer came, so it may not have changed. Try again.",
  /** When your server asks to be left alone for a while. */
  wait: "That was too often. Wait a while, and try again.",
  /** What stands there until `actions` are yours. */
  sample: "This is a sample: nothing was saved.",
};
