import type { PlaceFacts } from "glowyx-ui";
import {
  HashIcon,
  PaintRollerIcon,
  PanelsTopLeftIcon,
  PenToolIcon,
  SignpostIcon,
  StoreIcon,
} from "lucide-react";
import type { ReactNode } from "react";

/** Noor, the address and the prices are made up. */
export const text = {
  title: "Tell me what you want to put up",
  description:
    "Four short parts, all on this page. The better I know the wall, the closer the price I can name.",
  /** Written once: it stands beside the button and in the answer. */
  reply: "I answer within two working days.",
  privacy: "What you write is only for that answer.",
  stepsTitle: "What happens next",
  placeTitle: "The workshop",
};

/** What comes after the button, so that nobody has to guess. */
export const steps: readonly { title: string; text?: string }[] = [
  {
    title: "I read it and write back",
    text: "With the questions that are still open, if there are any.",
  },
  {
    title: "We look at the place",
    text: "At your door or on a video call, for half an hour. It costs nothing.",
  },
  {
    title: "You get a drawing and a price",
    text: "In writing, and good for 30 days. You owe nothing until you say yes.",
  },
];

/** Who you are, or `null`. The email is also where people can write to when sending fails. */
export const place: PlaceFacts | null = {
  name: "Noor Haddad",
  kind: "service",
  url: "https://haddad-lettering.example/",
  email: "noor@haddad-lettering.example",
  address: {
    lines: ["Noor Haddad", "Travessa dos Pincéis 8"],
    city: "Lisbon",
    postcode: "1100-000",
    country: "PT",
  },
};

export interface ProjectService {
  /** What your server gets. */
  value: string;
  label: string;
  icon?: ReactNode;
}
/** What you do: four to ten. With an empty list nobody is asked. */
export const services: readonly ProjectService[] = [
  { value: "shopfront", label: "A shop front", icon: <StoreIcon /> },
  { value: "window", label: "Letters on a window", icon: <PanelsTopLeftIcon /> },
  { value: "numbers", label: "House numbers", icon: <HashIcon /> },
  { value: "wayfinding", label: "Signs that show the way", icon: <SignpostIcon /> },
  { value: "wall", label: "A painted wall", icon: <PaintRollerIcon /> },
  { value: "mark", label: "A name drawn as a mark", icon: <PenToolIcon /> },
];

export interface ProjectTime {
  value: string;
  label: string;
  /** Brings a field for the month. Best the last one, since that field stands below the list. */
  asksMonth?: boolean;
}
/** Words, and no exact day that nobody knows yet. With an empty list nobody is asked. */
export const times: readonly ProjectTime[] = [
  { value: "soon", label: "As soon as you can" },
  { value: "quarter", label: "Within three months" },
  { value: "open", label: "I don't know yet" },
  { value: "month", label: "By a certain month", asksMonth: true },
];

/** Where one answer ends and the next begins, from small to large, or `null` to ask nobody. */
export const budget: { currency: string; steps: readonly number[] } | null = {
  currency: "EUR",
  steps: [1000, 3000, 8000],
};

/** What can be sent along, or `null` for no files. */
export const files: { accept: string; maxSize: number; maxFiles: number } | null = {
  accept: "image/*,.pdf",
  maxSize: 20_000_000,
  maxFiles: 8,
};

/** The language of the prices, the months and the country's name. */
export const locale = "en-GB";

export const labels = {
  /** The four parts of the form. */
  need: "What you need",
  terms: "When, and for how much",
  about: "About the work",
  you: "You",

  services: "Choose all that fit",
  when: "When should it be up?",
  month: "Which month?",
  budget: "What do you want to spend?",
  budgetHint: "A guess is enough. I plan by it, and the price comes later.",
  message: "What is it for, and where does it go?",
  messageHint: "The words, the size of the wall, what stands there now. Rough is fine.",
  files: "Pictures, plans or a sketch",
  name: "Name",
  email: "Email",
  firm: "Firm",
  optional: "(optional)",
  send: "Send the enquiry",
  sending: "Sending…",
  /** Beside the button, while files are still on their way after a press on it. */
  waiting: "It goes as soon as your files are there.",

  /** The answers about money. */
  upTo: (amount: string) => `Up to ${amount}`,
  between: (from: string, to: string) => `${from} to ${to}`,
  over: (amount: string) => `More than ${amount}`,
  unknown: "I don't know yet",

  /** At the top of the window on a phone. */
  progress: (filled: number, all: number) => `${filled} of ${all} filled in`,

  /** Above the parts, when something is wrong. */
  check: "Something is still missing",
  noServices: "Choose at least one thing that you need.",
  noMonth: "Choose the month, or another answer.",
  noMessage: "Write a sentence or two about the work.",
  noName: "Enter your name.",
  noEmail: "Enter your email address.",
  wrongEmail: "Check the address. It should look like name@example.com.",
  failed: "Your enquiry wasn't sent. Try again. All that you wrote is still here.",
  offline: "You're offline. Go on writing, and send it when you're connected again.",
  /** Offers the text as an email when it can't be sent. */
  mail: (address: ReactNode): ReactNode => (
    <>Or send it by email to {address}. Your text goes along, your files don't.</>
  ),
  cut: "[The rest had no room here. Copy it from the form.]",
  /** Where the browser runs no scripts. */
  noScript: "This form needs JavaScript. An email does as well:",

  /** What somebody began and didn't send. */
  draft: "You began an enquiry here",
  draftSince: (when: string) =>
    `It was kept in this browser on ${when}, without your name, your address and your files.`,
  goOn: "Go on with it",
  anew: "Begin anew",
  kept: "Kept in this browser for a week, without your name, your address and your files.",

  sent: "I have your enquiry",
  answer: (email: ReactNode): ReactNode => <>The answer goes to {email}.</>,
  /** Files that failed never hold an enquiry back. They are named afterwards. */
  lost: (names: string) =>
    `These files didn't come through: ${names}. Send them with your next email.`,
  /** The title of what is printed. */
  summary: (name: string) => (name ? `Enquiry to ${name}` : "Enquiry"),
  sentFiles: "Files",
  print: "Print it",
  again: "Send another",

  phone: "Phone",
  address: "Address",
  call: (phone: string) => `Call ${phone}`,
  directions: "Get directions",
  copyEmail: "Copy email address",
  copyAddress: "Copy address",

  /** The words of the field for the files. Those you leave out are English. */
  upload: {
    choose: () => "Choose files",
    drop: () => "Drop them here",
    rules: ({ maxSize, maxFiles }: { maxSize: string | null; maxFiles: number | null }) =>
      `Pictures or PDF, up to ${maxSize} each, ${maxFiles} at most`,
    list: "Files",
  },
  /** And those of the field for the month. */
  months: {
    choose: () => "Choose a month",
    change: (_: string, month: string) => `Change month, ${month}`,
  },
};
