import { pages, site } from "./pages";

/** What the pages of an order say besides the sections: while it is looked for, and when it isn't found. */
export const orderWords = {
  asking: "One moment, we look it up.",
  failed:
    "The shop doesn't answer at the moment. Your order is safe, only this page can't show it.",
  again: "Try again",
  /** The form, by the page that asks. */
  find: {
    title: "Which order?",
    text: "Its number stands on the slip in the parcel and in our letter. With the address you gave us we find it, and you don't need an account.",
    number: "Number of the order",
    numberHint: "Such as PW-20418",
    email: "E-mail address you ordered with",
    button: "Find it",
    missingNumber: "Write the number here.",
    missingEmail: "Write your e-mail address here.",
    wrongEmail: "Enter an address like name@example.com",
    /** It names both, and not which of them is wrong: that would tell strangers who buys here. */
    unknown:
      "We have no order with this number and this address. Look at both once more, or ask at the counter.",
    failed: "The shop doesn't answer. Please try again in a moment.",
  },
  another: {
    title: "Another order?",
    text: "One that you made on another device, or that you were given.",
  },
  /** On a device that knows none. */
  none: "This device knows of no order yet. Whatever you buy here stands here from then on.",
  /** The pages know the orders of this browser, and nothing more. */
  forget: "Forget the orders on this device",
  plain:
    "Without JavaScript this page can't look anything up. Write to us or ring us with the number of your order, and we do it for you.",
  /** The mail for another address, while the parcel isn't packed. */
  otherAddress: (number: string) => `${number}: please send it to another address`,
  /** From the parcel to all that was ordered. */
  whole: "See the whole order",
  leaves: "It isn't packed yet, so all of it can still be changed: write to us.",
};

const fill = (href: string) => `${href}?number={number}`;

/** The addresses of what can be done with an order. The sections put its number in the place of `{number}`. */
export const orderLinks = {
  order: fill(pages.order.href),
  thanks: fill(pages.thanks.href),
  giveBack: fill(pages.giveBack.href),
  ask: `mailto:${site.email}?subject={number}`,
};
