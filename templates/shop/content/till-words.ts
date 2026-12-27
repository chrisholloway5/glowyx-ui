import { money, shortDay, things } from "./words";

/** The words around the basket that no section has: the slip in the corner, and what is said of a line. */
export const tillWords = {
  /** Said of a line in the basket. */
  soldOut: "Sold out since you put it in",
  fewer: (left: number) => `Only ${left} left, so we count ${left}`,
  /** A code that counts, on the slip and in the sums. */
  code: (code: string) => `Code ${code}`,

  slip: {
    title: "Your slip so far",
    /** Folded to one line. */
    fold: "Fold the slip away",
    unfold: "Unfold the slip",
    goods: things,
    parcel: "Parcel",
    free: "free",
    total: "Together",
    tax: (tax: string, currency: string) => `${money(tax, currency)} of it is tax`,
    missing: (amount: string, currency: string) =>
      `${money(amount, currency)} more, and the parcel is free`,
    arrives: (first: string, last: string) =>
      first === last
        ? `At your door on ${shortDay(first)}`
        : `At your door from ${shortDay(first)} to ${shortDay(last)}`,
    look: "Look into the basket",
    pay: "To the till",
    old: "The shop doesn't answer, so this may be a little old.",
  },
};

/** What the page of the basket says besides. */
export const basketWords = {
  parcelTo: (country: string) => `Parcel to ${country}`,
  /** One for the goods and one for the parcel can go together, and no more. */
  oneCode:
    "One code for the goods and one for the parcel, and no more. Take the other one off first.",
  /** Without scripts there is no basket either. */
  plain:
    "The basket is kept in your browser, and that needs JavaScript. You can also order by letter or on the telephone: say what you want and where it goes.",
};

/** What the till says besides, and the page while an order is on its way. */
export const checkoutWords = {
  title: "The till",
  loading: "One moment, we fetch your basket.",
  /** The page of terms follows as a link. */
  agree: "With your order you agree to our",
  /** After the address, when it is in another country than the shop had thought. */
  moved: (country: string, total: string) =>
    `It goes to ${country}, so all prices are now those for ${country}: the goods come to ${total}.`,
  /** When everything in the basket was sold while somebody stood at the till. */
  allGone:
    "What was in your basket is sold out by now. Nothing was ordered, and nothing has been charged.",
  /** When the country was changed in another tab meanwhile. */
  otherCountry: "The country has changed in another window. Please look at the sum again.",
  collect: { name: "At our counter", detail: "We keep it for ten days" },
  /** Without scripts there is no till, but there is a telephone. */
  plain: {
    title: "The till needs JavaScript",
    text: "It asks your bank and works out the parcel, and can't do that without. You can also order by letter or on the telephone: say what you want and where it goes.",
  },
  /** At the till, when somebody comes back to it after an order, or has ordered in another window. */
  ordered: "What was in your basket went with your order.",
  /** On top of any page, when the answer to an order comes after all, and at the till after one. */
  arrived: (number: string) => `Your order has reached us. Its number is ${number}.`,
  /** The same, when somebody was about to order again. */
  earlier: (number: string) =>
    `Your order from before had reached us after all. Its number is ${number}, and nothing was ordered a second time.`,
  /** At the till, when the last order was settled on another page, and there is something new in the basket. */
  another: (number: string) =>
    `Your order ${number} has reached us. What is in your basket now is a new one.`,
  fresh: "None of your orders is still open. What is in your basket now is a new one.",
  see: "Look at it",
  /** Behind the reason why an order wasn't placed, when somebody has left the till meanwhile. */
  toTill: "Back to the till",
  close: "Close",
};

/** For whoever tries the shop out. It goes with lib/pretend.ts. */
export const pretendWords = {
  /** Somebody who has bought before. The days of these orders are counted from today. */
  guest: { email: "friederike@example.com", number: "PW-20418" },
  order: (number: string, email: string) =>
    `This shop only pretends. An order to look at is ${number}, of ${email}.`,
  placed: "This shop only pretends: nothing was bought, nothing is sent, and nobody gets a letter.",
  card: {
    title: "The fields of your payment provider stand here",
    text: "In a frame of theirs, so that no number of a card ever comes to the shop. This one only pretends. What should the bank say?",
    answers: {
      yes: "Yes",
      no: "No, it refuses",
      ask: "It asks the buyer first, in the bank's app",
      lost: "Yes, but the answer gets lost on the way",
    },
  },
  shop: {
    title: "This shop only pretends.",
    codes:
      "Nothing is sold here. Codes that work: SPRING10, LINEN20 from £100 on, FREEPOST. One that is over: SUMMER26.",
    text: "What if the shop behind it changes meanwhile?",
    troubles: {
      none: "All is as it was",
      dearer: "Everything costs a tenth more",
      gone: "Everything is sold out",
      offline: "The server doesn't answer",
    },
  },
};
