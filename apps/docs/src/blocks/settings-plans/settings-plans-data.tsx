import type { PlanPickerOption } from "glowyx-ui";

/** What somebody has, or wants: a plan, how often it is paid, and for how many people. */
export interface PlanChoice {
  plan: string;
  period: "month" | "year";
  seats: number;
  /** For a plan that isn't sold any more, and so isn't among `plans`. */
  name?: string;
}

/** A change that was made earlier and starts on `date`: "2026-07-15". */
export interface ComingChange extends PlanChoice {
  date: string;
}

/** What a change would cost, as your server has worked it out. The page adds nothing up by itself. */
export interface PlanQuote {
  /** `"now"`, or the day on which it begins: "2026-07-15". */
  startsAt: string;
  /** What the sum is made of, line by line. A credit is below nought. */
  lines: readonly { text: string; amount: string }[];
  /** What is charged at once, never below nought. What is left of a credit belongs into `next`. */
  dueNow: string;
  /** What is charged after that, and when. */
  next: { amount: string; date: string } | null;
  /** How tax stands to these sums: "Tax isn’t included." */
  tax?: string;
  /** What stops working. */
  losses?: readonly string[];
  /** What is over the limits of the new plan, each with the page on which it is cleared. */
  over?: readonly { text: string; action: string; href: string }[];
}

/** The smallest first. */
export const plans: readonly PlanPickerOption[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For up to five people and their first plans.",
    currency: "USD",
    unit: "person",
    prices: { month: "5.00", year: "50.00" },
    features: [
      { text: "Plans", value: "20" },
      { text: "Files", value: "5 GB" },
      { text: "Roles of your own", included: false },
      { text: "A log of who changed what", included: false },
    ],
    action: { label: "Choose Starter", href: "#starter" },
  },
  {
    id: "studio",
    name: "Studio",
    description: "For teams that plan together every day.",
    currency: "USD",
    unit: "person",
    prices: { month: "12.00", year: "120.00" },
    features: [
      { text: "Plans without a limit" },
      { text: "Files", value: "100 GB" },
      { text: "Roles of your own" },
      { text: "A log of who changed what", value: "90 days" },
    ],
    action: { label: "Choose Studio", href: "#studio" },
  },
  {
    id: "company",
    name: "Company",
    description: "For several workspaces and one sign-in for all of them.",
    currency: "USD",
    price: "custom",
    features: [
      { text: "Files", value: "1 TB" },
      { text: "A log of who changed what", value: "3 years" },
      { text: "Sign-in through your organisation" },
    ],
    action: { label: "Talk to us", href: "#company" },
  },
];

/** What Harbour Studio has now. */
export const current: PlanChoice = { plan: "studio", period: "month", seats: 9 };

/** How many people are in the workspace. There can't be fewer seats. */
export const people = 9;

/** Where people are removed. */
export const peopleHref = "#members";

/** The language of the sums and dates. */
export const locale = "en-US";

const persons = (count: number) => (count === 1 ? "1 person" : `${count} people`);

export const labels = {
  title: "Change the plan",
  /** `period` is "month" or "year". */
  now: (plan: string, seats: number, period: "month" | "year") =>
    `You have ${plan} for ${persons(seats)}, paid by the ${period}.`,
  nothingYet: "Nothing changes until you press the last button.",
  coming: (plan: string, seats: number, period: "month" | "year", day: string) =>
    `From ${day} you have ${plan} for ${persons(seats)}, paid by the ${period}.`,

  /** Above what a plan has. */
  yours: "What you have",
  more: "More than you have",
  less: "Less than you have",
  feature: (text: string, value?: string) => (value ? `${text}: ${value}` : text),
  without: (text: string) => `Without: ${text}`,

  seats: "People",
  seatsHint: (people: number) => `${persons(people)} are in the workspace now.`,
  fewer: "Remove somebody",
  moreSeats: "One more person",
  fewerSeats: "One person less",
  leastSeats: (least: string) => `${least} people are there now. Remove somebody first.`,
  mostSeats: (most: string) => `For more than ${most}, talk to us.`,
  seatsNow: (count: string) => `${count} people`,

  summary: "What it costs",
  unchanged: "This is what you have now, so nothing changes and nothing is charged.",
  alreadyChosen: "This is what you have chosen already, so nothing else changes.",
  working: "Working out what it costs",
  dueNow: "Due today",
  after: "After that",
  /** `sum` and `day` are ready to read. */
  next: (sum: string, day: string) => `${sum} on ${day}`,
  startsNow: "It starts at once.",
  starts: (day: string) =>
    `It starts on ${day}, when the time you have paid for is over. Until then all stays as it is.`,
  losses: "What stops then",
  over: "What is over the new limits",
  overText: "Clear these first. Nothing changes until then.",
  /** Said once the sum is there. */
  said: (sum: string) => `Due today: ${sum}`,

  /** The button always says what happens. */
  pay: (sum: string) => `Pay ${sum} and change`,
  change: "Change without a charge today",
  changeOn: (day: string) => `Change on ${day}`,
  /** Takes back a change that hasn't started. */
  stay: (plan: string) => `Stay with ${plan}`,

  done: (plan: string) => `Done. You have ${plan} now.`,
  doneOn: (day: string) => `Done. The change starts on ${day}.`,
  notWorkedOut: "The sum couldn’t be worked out, so nothing can be changed yet.",
  retry: "Try again",
  /** The payment may have gone through all the same. */
  offline:
    "No answer came, so it may have been paid or not. Trying again is safe: the same change is never paid twice.",
  /** Something else was chosen after that. */
  unsure:
    "No answer came to the change before this one, so it may have been paid or not. Load this page again before you change something else.",
  slow: "This takes longer than usual. It is still under way: please keep this page open.",
  wait: "That was too often. Wait a while, and try again.",
  error: "Error:",
  /** Stands there until `actions` are yours. */
  sample: "This is a sample: nothing was paid or changed.",
};

/** The words of the plans themselves, and of the switch above them. */
export const pickerLabels = {
  name: "Plan",
  period: "How often it is paid",
  monthly: "By the month",
  yearly: "By the year",
  saving: (percent: string, upTo: boolean) =>
    upTo ? `Up to ${percent} less by the year` : `${percent} less by the year`,
  periodShown: (period: "month" | "year") => `Prices by the ${period} are shown`,
  current: (otherPeriod: "month" | "year" | "once" | null) =>
    otherPeriod === "month"
      ? "Yours, by the month"
      : otherPeriod === "year"
        ? "Yours, by the year"
        : "Your plan now",
  quantity: ({ quantity, price }: { quantity: string; price: string }) => `${quantity} × ${price}`,
};

export const priceLabels = {
  custom: "Let’s talk",
  customCharge: "A price of its own",
  perMonth: () => "a month",
  monthly: "Paid by the month",
  monthlyOnly: "Paid by the month",
  yearly: (price: string) => `${price} once a year`,
  yearlyOnly: (price: string) => `${price} once a year`,
};
