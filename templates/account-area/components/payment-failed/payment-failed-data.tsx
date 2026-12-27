import { planOf } from "@/content/plans";
import { front, site } from "@/content/site";

const free = planOf("cottage")?.name;

export interface Card {
  /** What the card is called: "Visa". */
  brand: string;
  last4: string;
  /** Its last month: "2027-08". */
  expires: string;
}

/** Why it didn't go through. `unknown` when the bank gives no reason. */
export type Reason = "declined" | "expired" | "confirm" | "unknown";

/** What the page needs of the bill, and nothing else of the account. */
export interface FailedBill {
  /**
   * `open` is still to be paid, and so is `stopped`: its plan has ended meanwhile. `checking`: a payment is
   * under way, wherever it began, and it isn't known yet how it ended. `paid`: here, elsewhere or by another try.
   */
  status: "open" | "checking" | "stopped" | "paid";
  /** The number on the bill. Your server takes one payment for it, whatever is pressed, and in how many windows. */
  number: string;
  /** The day on the bill: "2026-06-15". */
  date: string;
  /** A decimal in the currency, tax and all. */
  amount: string;
  /** An ISO 4217 code. */
  currency: string;
  plan: string;
  reason: Reason;
  /** The card that was tried. `null` when it was taken away since. */
  card: Card | null;
  /** The days on which it was tried, the first one first. */
  tries: readonly string[];
  /** The day of the next try by itself. `null` when there is none left. */
  nextTry: string | null;
  /** The last day on which everything works. */
  until: string;
}

/** What only somebody who is signed in may see. */
export interface Account {
  /** Whose bill it is. */
  name: string;
  /** Where the bill lies as a file. */
  billHref: string;
  /** Back to the app. */
  home: { label: string; href: string };
}

/** The page passes what the server knows. */
export const bill: FailedBill = {
  status: "paid",
  number: "",
  date: "",
  amount: "0.00",
  currency: site.currency,
  plan: "",
  reason: "unknown",
  card: null,
  tries: [],
  nextTry: null,
  until: "",
};

/** Only whoever is signed in gets here, so nobody needs the way to the door. */
export const signIn = { label: front.signIn.title, href: front.signIn.href };

export const today = "";

/** The language of the dates and sums. */
export const locale = site.locale;

export const labels = {
  open: (sum: string) => `We couldn’t charge ${sum}`,
  stopped: (sum: string) => `The plan has stopped, and ${sum} is still open`,
  checking: (sum: string) => `A payment of ${sum} is under way`,
  paid: "Paid",
  /** `day` is that on the bill. */
  about: (plan: string, number: string, day: string) =>
    `For ${plan} at ${site.name}, bill ${number} of ${day}.`,

  /** Why, and what helps. `card` is missing when it was taken away since. */
  reasons: {
    declined: (card: string | undefined) =>
      `Your bank said no${card ? ` to ${card}` : ""}. Call them and ask them to allow it, or use another card.`,
    expired: (card: string | undefined) =>
      `${card ?? "The card"} has run out. Use another card, or the new one from your bank.`,
    confirm: (card: string | undefined) =>
      card
        ? `Your bank wants a yes from you for ${card}. Pay with it once more, and they will ask.`
        : "Your bank wants a yes from you. Pay once more, and they will ask.",
    unknown: (card: string | undefined) =>
      card
        ? `${card} didn’t go through, and the bank gave no reason. Try it once more, or use another card.`
        : "The card didn’t go through, and the bank gave no reason. Use another one.",
  } satisfies Record<Reason, (card: string | undefined) => string>,

  until: (day: string) => `Everything keeps working until ${day}.`,
  lastDay: (day: string) => `Today, ${day}, is the last day on which everything works.`,
  ended: (day: string) =>
    `It ran until ${day}. Since then you have ${free}, which is free. Nothing was deleted.`,

  /** The name of the choice, for a screen reader. */
  how: "How to pay",
  card: (brand: string, last4: string) => `${brand}, ending in ${last4}`,
  expires: (month: string) => `Runs out at the end of ${month}`,
  expired: "Run out",
  hasExpired: (month: string) => `It ran out at the end of ${month}.`,
  another: "Another card",
  /** Your provider has the number, and nobody else. */
  anotherNote: "It is used for the next bills too, and we never see its number.",
  /** In place of fields. */
  elsewhere:
    "You give it on the page of our payment provider. It is charged there, and then you are back here.",
  /** Stands there until `cardFields` are yours. */
  cardNumber: "Card number",
  noFields: "You give it on the page of our payment provider, which leads back here.",

  pay: {
    pay: (sum: string | null) => (sum ? `Pay ${sum}` : "Go on"),
    paid: (sum: string | null) => (sum ? `Paid ${sum}` : "Paid"),
    check: "See how it ended",
    pending: "The payment is under way.",
    slow: "This takes longer than usual. Please keep this page open.",
    confirm: "Your bank asks you now. Say yes there, in its app or in the text message.",
    unclear:
      "We can’t tell yet whether the payment went through. Please don’t pay again before you have looked.",
    failed: "It didn’t go through.",
    notCharged: "Nothing was charged.",
    changed: (sum: string) => `It is ${sum} now.`,
    warning: "Warning:",
    error: "Error:",
  },

  /** After a payment on this page. */
  paidNow: (sum: string) => `${sum} went through. Thank you.`,
  /** After a press that came too late: somebody else was faster, or a try by itself. */
  paidBefore: (sum: string) => `${sum} was paid already, so nothing was charged again.`,
  /** For a page that is opened, or still open, after it was paid. */
  isPaid: (sum: string) => `${sum} is paid, and nothing is left to do.`,
  goesOn: "Everything goes on as before.",
  /** For a plan that had stopped. */
  worksAgain: "Everything works again.",
  /** Behind `ended`, while its days aren't over yet. */
  goesOnOnce: (plan: string) => `Once this is paid, ${plan} goes on.`,
  /** For one whose days are over by now, so that paying brings nothing back. */
  staysStopped: `You still have ${free}. Choose another plan whenever you like.`,
  sample: "This is a sample: nothing was charged.",

  /** What was tried and what comes, by the day. */
  course: "What has happened, and what comes",
  tried: (count: number) => (count === 1 ? "First try" : `Try number ${count}`),
  refused: "It didn’t go through.",
  nextTry: "We try once more by ourselves",
  nextTryText: "With the card that is there by then.",
  end: "The last day of the plan",
  endText: `After it you have ${free}, which is free. Nothing is deleted.`,
  /** Read before each step, for those who can’t see its mark. */
  steps: { done: "Done", current: "Now", upcoming: "To come", error: "Failed" },

  /** For somebody who came from a mail and has nowhere to go back to. */
  close: "You can close this page.",
  billOf: "See the bill",
  forAccount: (name: string) => `For ${name}`,

  gone: "This link has run out",
  goneText:
    "It works for some days only, so that nobody finds it in an old mail. Sign in to pay, or have a new one sent.",
  sendLink: "Send a new link",
  /** It names no address, since anybody may hold the old link. */
  linkSent: "If the bill is still open, a new link is on its way to the address for the bills.",
  linkSample: "This is a sample: nothing was sent.",
  offline: "No answer came, so nothing may have been sent. Try again.",
  wait: "That was too often. Wait a while, and try again.",
  error: "Error:",

  /** The bar on top of the app. */
  bar: {
    /** Its name in a screen reader’s list of regions. */
    name: "Payment",
    failed: (sum: string) => `The payment of ${sum} didn’t go through.`,
    /** For those who can’t pay. They needn’t know the sum. */
    failedForOthers: `A payment for ${site.name} didn’t go through.`,
    told: (keeper: string) => `${keeper} has been told.`,
    stopped: `The plan has stopped, since a bill isn’t paid. You have ${free} now, and nothing was deleted.`,
    pay: "Pay now",
    /** It is back on the next day. */
    close: "Close until tomorrow",
    warning: "Warning:",
  },
};
