import { type Person, SamplePortrait } from "glowyx-ui";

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

/** Sillmoor, the studio on all pages of this kind, its people and this job are made up. */
export const job: Job = {
  id: "gardener",
  title: "Gardener, from March",
  about:
    "You look after what we have planted: 46 gardens in and around Ghent. You prune, water, mend, and tell us which of our ideas didn't work.",
  sample: true,
  where: "Ghent, and up to an hour around it",
  place: { city: "Ghent", country: "BE" },
  hours: "30 a week, Monday to Thursday",
  kind: "part-time",
  starts: "In March, or when you are free",
  pay: { min: 2900, max: 3300, currency: "EUR", per: "month" },
  contract: "For good, after two paid weeks",
  posted: "2029-11-30",
  /** Ours is far away, so that the form can be tried. */
  closes: "2030-01-31",
};

/** Where you are: the last day ends at midnight there, wherever the applicant is. */
export const timeZone = "Europe/Brussels";

/** The language of the days and the money: that of the page. */
export const locale = "en-US";

export const company: { name: string; href?: string } = {
  name: "Sillmoor",
  href: "https://sillmoor.example",
};

/** Where one comes from, or `null`. */
export const back: { label: string; href: string } | null = { label: "All jobs", href: "#jobs" };

/** What there is to do at first: three to five lines, as they really come. */
export const work: readonly { when: string; what: string }[] = [
  {
    when: "March",
    what: "You walk all 46 gardens with Wout, and learn which gates stick and who has the keys.",
  },
  {
    when: "April and May",
    what: "A round of twelve gardens is yours. You plan its days yourself, by the weather.",
  },
  {
    when: "Summer",
    what: "You water in the morning. On two evenings a month neighbours come, and you show them how.",
  },
  {
    when: "Autumn",
    what: "You sit at the drawing table with us, and say what should be planted differently next time.",
  },
];

/** Only what nobody can do the job without. Every line more keeps good people from writing to you. */
export const needs: readonly string[] = [
  "You have looked after gardens for two years or longer, for money or not",
  "You drive a van, or want to learn it and let us pay for that",
  "You speak Dutch well enough to talk with a caretaker about a broken tap",
];

/** What is nice to have. Say that one can learn it with you, if that is so. */
export const wishes: readonly string[] = [
  "You know how to prune old fruit trees",
  "You have laid stone, or mended a wall",
  "You like to explain things to nine-year-olds",
];

/** What one gets, as facts that somebody could check. */
export const offers: readonly { label: string; text?: string }[] = [
  { label: "Fridays off", text: "At the pay above, which is for four days." },
  { label: "30 days of holiday", text: "Three weeks of them in one go, in winter best." },
  {
    label: "Boots, coat, gloves",
    text: "Of your choice and in your size. New ones when they leak.",
  },
  { label: "Lunch on Wednesdays", text: "All of us at one table. Anselm cooks." },
];

/** What happens after somebody has applied, and how long each part takes. */
export const steps: readonly { title: string; text: string }[] = [
  {
    title: "We read it",
    text: "Maud and Wout do. You hear from us within five working days, also if it is a no.",
  },
  {
    title: "A walk",
    text: "An hour through one of the gardens, with both of them. We pay your ticket.",
  },
  {
    title: "Two weeks with us",
    text: "Paid like all others. Then both sides say yes or no, on the last Thursday.",
  },
];

/** Whom one works with every day. */
export const people: readonly { name: string; role: string; picture?: Person["picture"] }[] = [
  {
    name: "Wout Remmery",
    role: "Stone, and the van",
    picture: <SamplePortrait seed={8} crop="head" />,
  },
  {
    name: "Nele Pauwaert",
    role: "Trees and pruning",
    picture: <SamplePortrait seed={5} crop="head" />,
  },
];

/** Who answers questions: a person, and not an office. The email is also the way when the form fails. */
export const contact: {
  name: string;
  role?: string;
  picture?: Person["picture"];
  email: string;
  phone?: string;
} = {
  name: "Maud Everlant",
  role: "Gardens",
  picture: <SamplePortrait seed={9} crop="head" />,
  email: "maud@sillmoor.example",
  phone: "+32 9 000 00 00",
};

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
    id: "still-there",
    label: "What have you planted, built or mended that is still there?",
    hint: "Three sentences are enough.",
  },
  { id: "when", label: "From when could you start?", isShort: true },
];

/** What may be sent along, or `null` for no files. The files stay on the device until the form is sent. */
export const files: { accept: string; maxSize: number; maxFiles: number } | null = {
  accept: ".pdf,.odt,.docx,image/*",
  maxSize: 10_000_000,
  maxFiles: 3,
};

/** Shown once this one is closed, or an empty list. */
export const similar: readonly { title: string; href: string; about?: string }[] = [
  { title: "Apprentice joiner", href: "#apprentice", about: "Three years, paid, from September" },
];

/** Stands on paper alone: where the page is. `null` leaves it out. */
export const paper: string | null = "sillmoor.example/jobs/gardener";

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
  untilDay: "Until {date}, midnight in Ghent",
  untilToday: "Today is the last day, until midnight in Ghent",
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
  promise: "Maud and Wout read it. You hear from us within five working days, also if it is a no.",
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
  moreHint: "Also what you need from us at a talk, such as a way without steps.",
  optional: "(optional)",
  send: "Send the application",
  sending: "Sending…",
  privacy: "Only Maud and Wout see it. We delete it six months after the job is given away.",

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
