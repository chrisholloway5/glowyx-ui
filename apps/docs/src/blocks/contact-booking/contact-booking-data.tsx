import {
  type AppointmentPickerLabels,
  type DateStripLabels,
  type MessageFormLabels,
  type Person,
  SamplePortrait,
} from "glowyx-ui";
import type { ReactNode } from "react";

export interface TalkWay {
  value: string;
  label: string;
  /** Asks for a number too, which you need to call. */
  asksPhone?: boolean;
}

/** The language of the dates and times: that of the page. */
export const locale = "en-US";

/** Sillmoor, the studio on all pages of this kind, and its people are made up. */
export const text = {
  title: "Half an hour, before anybody draws a line",
  description:
    "Choose a time, and say in two sentences what it is about. Afterwards you know whether we are the right ones, also if we aren't.",
};

/** With whom, or `null`. */
export const host: Pick<Person, "id" | "name" | "role" | "picture" | "focalPoint"> | null = {
  id: "maud",
  name: "Maud Everlant",
  role: "Gardens",
  picture: <SamplePortrait seed={9} crop="head" />,
};

/** What people want to know before they give away half an hour. */
export const facts: readonly { label: ReactNode; text: ReactNode }[] = [
  { label: "How long", text: "30 minutes" },
  { label: "What it costs", text: "Nothing" },
  { label: "What helps", text: "One photo of the place, as it is today" },
];

/** Another way to you, for whom no time suits, or `null`. It works without a script as well. */
export const other: { text: string; label: string; href: string } | null = {
  text: "No time that suits you?",
  label: "Write to Maud",
  href: "mailto:maud@sillmoor.example",
};

/** How long it takes, in minutes. */
export const duration = 30;

/** Your own clock and its place. Visitors see their own time, and yours beside it where the two differ. */
export const home = { timeZone: "Europe/Brussels", place: "Ghent" };

/** How you can talk. With one way, nobody is asked. */
export const ways: readonly TalkWay[] = [
  { value: "video", label: "On a video call" },
  { value: "phone", label: "By phone, and you call me", asksPhone: true },
];

/** The words of the days and the times, which the library writes in English. */
const picker: Partial<Omit<AppointmentPickerLabels, "timeZone"> & DateStripLabels> = {
  day: "Day",
  time: "Time",
  findZone: "Search a city or country",
  showZones: "Show all time zones",
  free: (count) => (count ? `${count} free ${count === 1 ? "time" : "times"}` : "no free times"),
  freeOn: (count, date) => `${count} free ${count === 1 ? "time" : "times"} on ${date}`,
  none: (days) => `No free times on ${days}.`,
  opening: (date) => `Nothing is free before ${date}.`,
  notChosen: "No time chosen yet",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousDays: "Previous days",
  nextDays: "Next days",
  backTo: (date) => `Back to ${date}`,
  nextFree: (date) => `Next free day: ${date}`,
  today: "Today",
  selected: "the chosen day",
  unavailable: "not available",
  chooseMonth: "Choose a month",
  chooseYear: "Choose a year",
  slots: {
    times: (date) => `Times on ${date}`,
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    loading: "Loading times",
    findNext: "Next free time",
    error: "The times could not be loaded.",
    retry: "Try again",
    confirm: "Next",
    gone: (times) => `${times} was just taken. Choose another time.`,
  },
  // `city` translates the names of the cities: it gets the zone and its English name.
  zones: {
    suggested: "Suggested",
    local: "Your time zone",
    empty: "No time zone found.",
    americas: "Americas",
    europe: "Europe",
    africa: "Africa",
    asia: "Asia",
    oceania: "Oceania",
    antarctica: "Antarctica",
  },
};

/** The words of the fields. */
const fields: Partial<MessageFormLabels> = {
  name: "Name",
  email: "Email address",
  phone: "Phone number",
  message: "What is it about?",
  optional: "(optional)",
  invalid: "Check the address. It should look like name@example.com.",
  tooLong: "This is too long. Shorten it to send it.",
  missing: (name) =>
    ({ name: "Enter your name.", phone: "Enter the number that we should call." })[name] ??
    "Enter your email address.",
};

export const labels = {
  /** In place of the times where scripts are off. */
  noScript: "To choose a time here, your browser has to run scripts.",
  picker,
  fields,
  /** The name of the days and times, for a screen reader. */
  times: "Choose a time",
  /** Before the choice of the time zone. */
  zone: "All times in",
  /** The name of that choice, for a screen reader. */
  zoneName: "Your time zone",
  /** The form, for a screen reader. */
  form: "Your details",
  back: "Another time",
  /** Under the chosen time: whose clock it is. */
  clock: (city: string, offset: string) => `${city} time (${offset})`,
  /** Behind it, where your clock shows another time. */
  ours: (time: string, place: string) => `${time} in ${place}`,
  way: "How do we talk?",
  book: "Book this time",
  /** Beside the button. True until your app has answered, so leave it there. */
  notYet: "Nothing is booked yet. The time is yours once it says so here.",
  /** When somebody else was faster. After a try without an answer it may have been the visitor's own. */
  taken: (time: string, isSecondTry: boolean) =>
    isSecondTry
      ? `${time} is taken now, perhaps by your first try. Look for our email before you choose another time.`
      : `${time} was taken a moment ago. What you wrote is still here.`,
  /** When the page was open for so long that the time is over. */
  past: (time: string) => `${time} has gone by. What you wrote is still here.`,
  /** Above the free times around it. */
  near: "Free close to it",
  /** When no answer came. Your app may have booked it all the same, so nothing is promised here. */
  failed:
    "No answer came, so we can't say whether it is booked. Check your connection and press again: you won't be booked twice. What you wrote is still here.",
  /** Without a connection, where nothing can have been sent. */
  offline: "You are offline, so nothing was sent. What you wrote is still here.",
  booked: "It is booked",
  /** What comes next. */
  next: (email: string) => `The link and all you need go to ${email}.`,
  when: "When",
  where: "How",
  /** The title of the entry in the visitor's calendar. */
  event: (host: string) => (host ? `Talk with ${host}` : "Our talk"),
  addToCalendar: "Add to calendar",
  calendarSaved: "Calendar file saved",
  over: "This talk is over",
  /** To the address that your app gives for it. */
  manage: "Move or cancel it",
};
