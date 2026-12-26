/** The small words of all pages: on buttons, above lists, for screen readers. For another language, begin here. */

/** What screen readers and browsers take the site for. */
export const language = "en-IE";
/** "rtl" for one that is written from the right, such as Arabic: the pages turn round by themselves. */
export const direction: "ltr" | "rtl" = "ltr";
/** How days, numbers and sums are written: "22 May 2026", "€412,000". */
export const locale = "en-IE";
/** Of all prices and wages. */
export const currency = "EUR";

export const words = {
  /** The first link of every page, for the keyboard. */
  skip: "Skip to content",
  /** What a screen reader says after the name in the logo. */
  home: "Home",
  menu: "Menu",
  close: "Close",
  /** The names of the lists of links, for a screen reader. */
  main: "Main",
  elsewhere: "Elsewhere",
  footer: "Footer",

  /** At the foot of every page, while `isSample` in office.ts is true. */
  sample:
    "A sample: the office, its people, its stairs and its customers are invented. The models were made for this site.",
  /** Beside a quote, a customer or a job of the sample. */
  sampleMark: "Sample",

  /** The two numbers are counted by the page itself: the steps that were drawn on it, and how high they are. */
  cameDown: ["You have come down ", " steps on this page, ", " cm in all. It is drawn at a pixel to the centimetre."],

  /** Numbers of a stair, in tables and beside drawings. */
  steps: (count: number) => (count === 1 ? "1 step" : `${count} steps`),
  stair: {
    height: "Height",
    step: "One step",
    length: "Length",
    price: "Price",
    /** Behind the price of a whole stair. */
    each: (price: string) => `${price} a step`,
    /** "16.8 cm high, 29.4 cm deep" */
    size: (rise: string, going: string) => `${rise} high, ${going} deep`,
  },

  allWork: "All our stairs",
  allServices: "All services",
  finished: "Finished",
  where: "Where",
  talkTo: (name: string) => `Talk to ${name}`,
  shown: "Where we have done it",
  includes: "What is in it",
  price: "What it costs",
  from: (price: string) => `From ${price}`,
};
