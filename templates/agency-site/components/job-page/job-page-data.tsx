import type { Person } from "glowyx-ui";
import { name, timeZone as ourZone } from "@/content/office";
import { locale as ourLocale } from "@/content/words";

export interface Job {
  /** Keeps the drafts of two jobs apart, and is what your server gets. Not the title, which may change. */
  id: string;
  title: string;
  /** What one does all day, in one or two sentences. */
  about: string;
  /**
   * Writes the word Sample beside the title and keeps the job away from search engines. Delete this line when
   * the job is a real one: then they get its facts, until its last day.
   */
  sample?: boolean;
  /** Where one works, as people say it. */
  where: string;
  /** The same for search engines. `country` has two letters. */
  place?: { city: string; country: string };
  /** One can do it from home, all the time. `countries` says where one may live then. */
  remote?: boolean;
  countries?: readonly string[];
  hours: string;
  kind: "full-time" | "part-time" | "contractor" | "temporary" | "intern";
  starts: string;
  /**
   * What it pays, from and to, before tax: `null` only while nobody knows. In the EU people have a right to
   * know it before the first talk, and everywhere it saves both sides one.
   */
  pay: { min: number; max?: number; currency: string; per: "hour" | "month" | "year" } | null;
  contract?: string;
  /** The day it was put up: "2029-11-30". */
  posted: string;
  /** The last day to apply. After midnight where you are, the form is gone. Without one it stays open. */
  closes?: string;
  /** It takes nobody any more, whatever `closes` says. */
  closed?: boolean;
}

/** The jobs are files in content/jobs/. The page of each hands over what is different, and what they share stands here. */
export const job: Job = {
  id: "",
  title: "",
  about: "",
  where: "",
  hours: "",
  kind: "full-time",
  starts: "",
  pay: null,
  posted: "",
};

/** Where you are: the last day ends at midnight there, wherever the applicant is. */
export const timeZone = ourZone;

export const locale = ourLocale;

export const company: { name: string; href?: string } = { name };

export const back: { label: string; href: string } | null = null;

export const work: readonly { when: string; what: string }[] = [];

export const needs: readonly string[] = [];

export const wishes: readonly string[] = [];

/** What one gets, as facts that somebody could check. */
export const offers: readonly { label: string; text?: string }[] = [
  {
    label: "Fridays off",
    text: "The workshop is shut, and the pay above is for a week without them.",
  },
  {
    label: "30 days of holiday",
    text: "Three weeks of them in one go, while the schools are open.",
  },
  {
    label: "Boots, and what goes with them",
    text: "Of your choice and in your size. New ones when they leak.",
  },
  {
    label: "The bread",
    text: "Tomas bakes on Mondays. Nobody has asked for that, and nobody wants it to stop.",
  },
];

/** What happens after somebody has applied, and how long each part takes. */
export const steps: readonly { title: string; text: string }[] = [
  {
    title: "We read it",
    text: "You hear from us within five working days, also if it is a no.",
  },
  {
    title: "Two hours here",
    text: "You see the workshop, walk on the paper stair of the week, and tell us what is wrong with it. We pay your ticket.",
  },
  {
    title: "A week with us",
    text: "Paid as all others are. Then both sides say yes or no, on the Thursday.",
  },
];

export const people: readonly { name: string; role: string; picture?: Person["picture"] }[] = [];

export const contact: {
  name: string;
  role?: string;
  picture?: Person["picture"];
  email: string;
  phone?: string;
} = { name: "", email: "" };

/**
 * Two questions about the work, whose answers tell more than a letter. An empty list leaves them out.
 *
 * The form asks for a name, an email, a file or a link, these two and one free field. It leaves out age, picture,
 * family, where somebody was born and what they earned before, and please don't add them: none of it says how
 * somebody works, all of it can make you unfair without your knowing, and in many countries a no after such a
 * question ends in court.
 */
export const questions: readonly {
  /** Its name for your server. These are taken: id, job, name, email, link, more, files. */
  id: string;
  label: string;
  hint?: string;
  /** One line is enough. */
  isShort?: boolean;
}[] = [
  {
    id: "something-made",
    label: "What have you made that somebody still uses every day?",
    hint: "Three sentences are enough. It needn't be a stair.",
  },
  { id: "when", label: "From when could you start?", isShort: true },
];

/** What may be sent along, or `null` for no files. The files stay on the device until the form is sent. */
export const files: { accept: string; maxSize: number; maxFiles: number } | null = {
  accept: ".pdf,.odt,.docx,image/*",
  maxSize: 10_000_000,
  maxFiles: 3,
};

export const similar: readonly { title: string; href: string; about?: string }[] = [];

export const paper: string | null = null;

/** What stands in curly brackets is filled in, and may stand anywhere in the sentence. */
export const labels = {
  sample: "Sample",
  /** The names of the facts below the title. */
  facts: "The job in short",
  where: "Where",
  hours: "Hours",
  starts: "Start",
  pay: "Pay",
  contract: "Contract",
  until: "Apply",

  /** With `max`, and without. `{per}` is one of the three below. */
  payLine: "{pay} {per}, before tax",
  payFrom: "From {pay} {per}, before tax",
  perHour: "an hour",
  perMonth: "a month",
  perYear: "a year",

  /** The last day, whose midnight is yours. */
  untilDay: "Until {date}, midnight in Ireland",
  untilToday: "Today is the last day, until midnight in Ireland",
  untilFound: "Until we have found somebody",
  closedOn: "Closed since {date}",
  closedNow: "Closed",

  work: "Your first months",
  needs: "What you need",
  wishes: "What is nice to have, and can be learned here",
  offers: "What you get",
  steps: "How it goes on",
  people: "Who you work with",

  /** The buttons that lead to the form, and the title of the form. */
  apply: "Apply",
  /** How long it takes. Try it yourself with a clock. */
  effort: "About ten minutes. No account, and no letter.",
  ask: "Questions? Call or write.",
  call: "Call {phone}",

  /** Beside the form. */
  formTitle: "Apply here",
  promise: "You hear from us within five working days, also if it is a no.",
  notAsked:
    "We don't ask for your age, a picture, your family or what you earned before. Leave them out.",

  name: "Name",
  nameHint: "The one we should call you by.",
  email: "Email",
  emailHint: "The answer goes there.",
  /** Below an address with a slip in it, and the names of its two buttons. */
  suggestion: "Did you mean {email}?",
  useEmail: "Use {email}",
  keepEmail: "Keep {email}",
  files: "Files, if you have any",
  link: "A link, if you have one",
  linkHint: "A page of yours, a profile, or a folder with pictures.",
  more: "What else should we know?",
  moreHint: "Also what you need from us at a talk. There is a way to our office without steps.",
  optional: "(optional)",
  send: "Send the application",
  sending: "Sending…",
  privacy: "We delete it six months after the job is given away.",

  check: "Something is still missing",
  noName: "Enter your name.",
  noEmail: "Enter your email address.",
  wrongEmail: "Check the address. It should look like name@example.com.",
  noAnswer: "Write a sentence, or that you don't know yet.",
  /** The same in the list above the form, where two of them would read alike. */
  noAnswerTo: "No answer yet: {question}",
  wrongLink: "Check the link. It should look like example.com/me.",
  /** Only where that is sure: without a connection, and where your server says no without a reason. */
  failed:
    "Your application wasn't sent. Try again. All that you wrote is still here, and your files too.",
  /** No answer came. Your server knows by its `id` that the second one is the first one again. */
  unsure:
    "No answer came, so nobody knows whether your application has arrived. Send it again: it counts once. All that you wrote is still here, and your files too.",
  /** After some seconds, with a button beside it. */
  slow: "Still on its way. That can take a while on a slow line.",
  stop: "Stop",
  goneFiles:
    "One of your files can't be read any more, so nothing was sent. Take it out, and choose it again.",
  /** Beside the file itself. */
  goneFile: "It was moved or changed since you chose it.",
  offline: "You're offline. Go on writing, and send it when you're connected again.",
  /** Offers the text as an email when it can't be sent. */
  mail: "Or send it by email to {email}. Your text goes along. Add your files there yourself.",
  cut: "[The rest had no room here. Copy it from the form.]",
  subject: "Application: {title}",
  /** Where the browser runs no scripts. */
  noScript: "The form needs JavaScript. An email does as well:",

  draft: "You began an application here",
  draftSince:
    "It was kept in this browser on {date}, without your name, your address, your link and your files.",
  goOn: "Go on with it",
  anew: "Begin anew",
  kept: "Kept in this browser for two weeks, without your name, your address, your link and your files.",

  sent: "We have your application",
  answer: "The answer goes to {email}.",
  sentFiles: "With it came: {names}",
  /** Whoever opens the page again on the same device. */
  before: "You applied here on {date}",
  beforeText:
    "From this device, that is. If it wasn't you, or if something has changed, apply again.",
  again: "Apply again",

  /** For somebody who had begun to write when the last day ended. Keep it only if it is true. */
  late: "The last day is over. You began in time: send it now, and we still read it.",

  closed: "This job is no longer free",
  closedText: "It closed on {date}. The page stays, so that you can see what we look for.",
  closedTextNow: "The page stays, so that you can see what we look for.",
  similar: "Free just now",

  /** The answer while the sample stands in for your server. */
  sampleSent: "Nothing was sent. This is a sample",

  /** The words of the field for the files. Those you leave out are English. */
  upload: {
    choose: () => "Choose files",
    drop: () => "Drop them here",
    rules: ({ maxSize, maxFiles }: { maxSize: string | null; maxFiles: number | null }) =>
      `PDF, text or pictures, up to ${maxSize} each, ${maxFiles} at most`,
    list: "Files",
  },
};
