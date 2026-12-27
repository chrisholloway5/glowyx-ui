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
  cameDown: ["You have come down ", " steps on this page, ", " cm in all."],
  /** Left out wherever it isn't true: on a phone, and below a stair that is drawn smaller. */
  oneToOne: "Where people stand on them, a pixel is a centimetre.",

  /** The drawing of all stairs. */
  scale: {
    title: "All of them, at one scale",
    /** In its place, when there are more than a drawing can hold. */
    some: (count: number) => `Our ${count} highest, at one scale`,
    description:
      "The figure at the top is 1.70 m tall. The harbour is the oldest, and the longest is the one that made us known.",
  },

  /** The numbers of a stair, beside its drawing. */
  steps: (count: number) => (count === 1 ? "1 step" : `${count} steps`),
  stair: {
    step: "One step",
    /** "16.8 cm high, 29.4 cm deep" */
    size: (rise: string, going: string) => `${rise} high, ${going} deep`,
    height: "Up and down",
    length: "Along the ground",
    each: "Price of a step",
    figure: "The figure at the top is 1.70 m tall.",
  },

  allWork: "All our stairs",
  allServices: "All services",
  /** Among the facts of a project. */
  finished: "Finished",
  where: "Where",
  price: "Price",
  /** Above what a project's text begins with. */
  first: "How it began",
  /** The end of a project's page. `service` is one that has shown this project. */
  call: {
    title: "Is there a place like this where you are?",
    text: (service: string) =>
      `Then begin with half an hour. It costs nothing, and it is about this: ${service}.`,
    label: "Choose a time",
  },

  /** On the page of a service. */
  service: {
    price: "What it costs",
    from: (price: string) => `From ${price}`,
    includes: "What is in it",
    ask: "Who does it",
    talk: "Talk about it for half an hour",
    shown: "Where we have done it",
  },

  /** On the page of a job. */
  allPeople: "The office and its people",
};
