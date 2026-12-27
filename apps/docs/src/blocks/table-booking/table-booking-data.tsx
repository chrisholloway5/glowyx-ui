import { type HoursOverride, SamplePicture, toInstant, type WeeklyHours } from "glowyx-ui";
import type { ReactNode } from "react";
import type { BookingTime } from "./table-booking-times";

export const text = {
  title: "Book a table",
};

/** How days, times and prices are written. */
export const locale = "en-GB";
export const currency = "EUR";

/** Clocks of the restaurant: every time below is one of its own, wherever the guest is. */
const timeZone = "Europe/Lisbon";

/** When the kitchen cooks, in an ordinary week. A day that isn't there is closed. */
export const hours: WeeklyHours = {
  timeZone,
  week: Object.fromEntries(
    [0, 2, 3, 4, 5, 6].map((day) => [
      day,
      [
        { start: "12:00", end: "15:30" },
        { start: "18:00", end: "23:00" },
      ],
    ]),
  ),
};

/** Days that are not like the others, and why, which guests read. One without `spans` is closed. */
export const holidays: readonly HoursOverride[] = [
  { date: "2026-10-14", spans: [], label: "a wedding" },
  { date: "2026-10-18", spans: [{ start: "12:00", end: "17:00" }], label: "Harvest festival" },
  { date: "2026-12-24", spans: [], label: "Christmas Eve" },
  { date: "2026-12-25", spans: [], label: "Christmas" },
  { date: "2026-12-31", spans: [{ start: "18:00", end: "23:30" }], label: "New Year's Eve" },
];

/** The sample stands still at this moment, a Friday at noon. Put `null` here, and it goes by the clock. */
export const at: string | null = "2026-10-09T12:40:00+01:00";

type Table = Partial<Pick<BookingTime, "note" | "most" | "full">> & { until?: string };

/** The tables of one day by the time they are free, on the restaurant's clock. */
const tablesOn = (day: string, tables: Record<string, Table>): BookingTime[] =>
  Object.entries(tables).map(([time, { until, ...table }]) => ({
    ...table,
    start: toInstant(`${day}T${time}`, timeZone),
    ...(until && { until: toInstant(`${day}T${until}`, timeZone) }),
  }));

const full = { full: true };
const garden = { note: "garden, if dry" };
const quiet = {
  "12:00": {},
  "12:30": {},
  "13:15": garden,
  "18:00": {},
  "18:30": garden,
  "19:00": {},
  "19:30": {},
  "20:15": {},
  "21:00": {},
};

/**
 * The free tables of the next days. On your page they come from your book: hand over the list here, or a function
 * as `findTimes`, which is asked for each day and number of people.
 */
export const times: readonly BookingTime[] = [
  ...tablesOn("2026-10-09", {
    "13:15": { most: 2, note: "at the bar" },
    "18:00": { until: "20:00" },
    "18:30": { most: 4, ...garden },
    "19:00": full,
    "19:30": full,
    "20:00": full,
    "20:30": { most: 2, note: "at the bar" },
    "21:15": { most: 6 },
  }),
  ...tablesOn("2026-10-10", {
    "12:30": full,
    "13:00": full,
    "18:30": full,
    "19:00": full,
    "20:00": full,
    "21:00": full,
  }),
  ...tablesOn("2026-10-11", {
    "12:30": {},
    "13:00": { most: 4 },
    "18:30": { most: 6 },
    "20:00": full,
    "20:45": {},
  }),
  ...["2026-10-13", "2026-10-15", "2026-10-20", "2026-10-21", "2026-10-22"].flatMap((day) =>
    tablesOn(day, quiet),
  ),
  ...tablesOn("2026-10-16", { ...quiet, "19:30": full, "20:15": { most: 2 } }),
  ...tablesOn("2026-10-17", { "12:30": { most: 4 }, "18:00": {}, "19:00": full, "21:30": {} }),
  ...tablesOn("2026-10-18", { "12:00": {}, "12:30": full, "14:30": garden }),
];

/** Asked for from so many people on, or `null`. It is told here, and paid on your payment page. */
export const deposit: { from: number; each: string; terms: string } | null = {
  from: 6,
  each: "10.00",
  terms: "It comes off your bill, and back to you when you cancel in time.",
};

export const phone: { label: string; href: string } | null = {
  label: "+351 210 555 019",
  href: "tel:+351210555019",
};

/** What stands beside the choices, or `null`. */
export const place: { name: string; address: string; href?: string; picture?: ReactNode } | null = {
  name: "Brindlecote",
  address: "Rua do Salgueiro 14, 1100-998 Lisbon",
  href: "#way-here",
  picture: (
    <SamplePicture scene="table" label="Laid tables in the dining room, before the evening" />
  ),
};

const peopleOf = (count: number) => (count === 1 ? "1 person" : `${count} people`);

export const labels = {
  ring: "Or ring us:",
  people: "People",
  person: peopleOf,
  more: "More",
  /** From here on nobody books at a press: the kitchen puts tables together. */
  group: "For a larger table we look first, and then ring you.",
  howMany: "How many",
  onePerson: "One person more",
  onePersonLess: "One person fewer",
  mostPeople: (most: string) => `For more than ${most}, please ring us`,
  leastPeople: (least: string) => `${least} at least`,
  day: "Day",
  closedDays: (days: string) => `Closed: ${days}`,
  /** Under a day and in its name, as is the word for a day without a table for so many. */
  closedDay: "Closed",
  fullDay: "Full",
  /** On a day with other hours than usual: "Harvest festival: 12:00 to 17:00". */
  otherHours: (why: string, hours: string) => `${why}: ${hours}`,
  span: (start: string, end: string) => `${start} to ${end}`,
  /** The words of the days, and of the whole month that a large table can choose from. */
  days: {
    today: "Today",
    selected: "Chosen",
    unavailable: "Not to be booked",
    previousDays: "Previous days",
    nextDays: "Next days",
    backTo: (date: string) => `Back to ${date}`,
    chooseDate: "Choose a day",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    chooseMonth: "Choose a month",
    chooseYear: "Choose a year",
  },
  time: "Time",
  times: (day: string) => `Times on ${day}`,
  lunch: "Lunch",
  dinner: "Dinner",
  until: (time: string) => `until ${time}`,
  count: (count: number) => (count === 1 ? "1 free time" : `${count} free times`),
  loading: "Looking for tables",
  failed: "The free tables could not be loaded.",
  retry: "Try again",
  gone: (times: string) => `${times} was just taken. Choose another.`,
  /** The times that somebody else has, in one sentence and not as grey buttons. */
  full: (times: string) => `Full at ${times}.`,
  empty: (day: string, people: string) => `Nothing free on ${day} for ${people}.`,
  near: "Free near it",
  waitingList: "Waiting list",
  wishedTime: "The time you'd like",
  anyTime: "Any time that day",
  /** For a guest whose own clock shows another time. */
  abroad: "These are times of the restaurant's clock, not of yours.",
  noHours: "Closed on this day. Choose another.",
  goOn: "Your details",
  /** The form behind a time. */
  details: "Your details",
  close: "Back to the times",
  /** Before it is sent, so nothing is theirs yet. */
  stay: (time: string) => `You would have the table until ${time}.`,
  deposit: (sum: string, each: string) => `We ask for a deposit of ${sum}, ${each} for each guest.`,
  name: "Name",
  nameMissing: "Whom is the table for?",
  phone: "Telephone",
  phoneWhy: "So that we can answer, and only for this table.",
  phoneMissing: "Without a number we can't answer.",
  phoneShort: "This number looks too short.",
  wishes: "Wishes",
  optional: "optional",
  wishesWhy: "An allergy, a high chair, a wheelchair, a birthday.",
  send: "Ask for this table",
  sendGroup: "Ask for a large table",
  sendWaiting: "Put me on the waiting list",
  sendChange: "Ask for the change",
  sending: "One moment",
  /** Somebody else took it while the guest was typing. */
  quicker: (time: string) =>
    `Somebody was quicker: ${time} is gone. What you typed is still here, so choose another time.`,
  /** No answer for ten seconds. */
  slow: "This takes longer than usual. Please don't send it twice: if nothing comes, ring us.",
  /** The request went out and nothing came back: it may have arrived. */
  unknown:
    "No answer came, so we can't tell whether your request arrived. Please ring us before you send it again.",
  /** Said while nobody takes the request: take it out once you pass `onBook`. */
  sample: "This is a sample: nothing is sent.",
  /** What the guest reads afterwards. */
  asked: "Asked for, not yet confirmed",
  askedText: "We look at the book and ring you. Until then the table isn't yours.",
  /** After the change of a table that was confirmed. Keep that one until you confirm the change. */
  askedChangeText: (booking: string) =>
    `We look at the book and ring you. Until then your booking stays as it was: ${booking}.`,
  askedGroup: "We have your request",
  askedGroupText: "We see how the tables fit together, and ring you.",
  askedWaiting: "You are on the waiting list",
  askedWaitingText: "We ring you as soon as somebody gives a table back.",
  confirmed: "Your table is booked",
  confirmedText: "We look forward to seeing you.",
  over: "This was your table",
  /** The same for one that was never confirmed. */
  overAsked: "This day has passed",
  /** Of a table, of a request, and of a place on the waiting list. */
  cancelled: "It is cancelled",
  cancelledText: "Thank you for telling us. Somebody else will be glad of it.",
  when: "When",
  forWhom: "For",
  code: "Code",
  pay: "Pay the deposit",
  /** The name of the entry in a calendar. */
  event: (house: string, people: string) => `${house}, ${people}`,
  eventAsked: (house: string, people: string) => `${house}, ${people} (asked for)`,
  calendar: "Add to calendar",
  change: "Change",
  keep: "Leave it as it is",
  changing: (booking: string) => `You are changing: ${booking}.`,
  cancel: "Cancel",
  tooLate: (hours: number) =>
    `It is less than ${hours === 1 ? "an hour" : `${hours} hours`} away. To change or cancel, please ring us.`,
  sure: "Cancel this?",
  sureText: "Somebody else can have the table then.",
  /** While a change is asked for and the first booking still holds. */
  sureBoth: (booking: string) => `Your booking goes with it: ${booking}.`,
  no: "No, keep it",
  yes: "Yes, cancel it",
  /** Nothing came back, so it may have arrived. */
  notCancelled:
    "No answer came, so we can't tell whether it is cancelled. Please try again, or ring us.",
  again: "Book another table",
  hours: "When we cook",
  /** The words of the table with the hours. */
  table: {
    closedDay: "Closed",
    allDay: "Day and night",
    everyDay: "Every day",
    to: "to",
    range: (start: string, end: string) => `${start} to ${end}`,
  },
  way: "How to get here",
  /** For a browser without scripts. */
  noScript: "To book, ring us:",
};
