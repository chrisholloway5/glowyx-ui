import { type Allergen, chairs, kitchen, tables } from "./house";
import { site } from "./site";

/**
 * The words of the pages. What they say about hours, tables and prices comes from content/house.ts, so that it is
 * true after a change there too.
 */

/** As in a letter: "thirty", and "31" where that is no round word. */
const numbers: Record<number, string> = {
  1: "One",
  2: "Two",
  3: "Three",
  4: "Four",
  5: "Five",
  6: "Six",
  7: "Seven",
  8: "Eight",
  20: "Twenty",
  25: "Twenty-five",
  30: "Thirty",
  40: "Forty",
};
const inWords = (count: number) => numbers[count] ?? String(count);

/** A day of this week, and a time on it. */
export const near = {
  today: "today",
  tomorrow: "tomorrow",
  at: (day: string, time: string) => `${day} at ${time}`,
};

export const lamp = {
  /** What a screen reader calls it. It says besides whether it is lit. */
  name: "The lamp",
  light: "Light the lamp",
  putOut: "Let the day in",
};

export const header = {
  main: "Pages",
  menu: "Menu",
  book: "Book a table",
  /** On a phone. */
  bookShort: "Book",
};

/** Without an answer to a booking's or an order's link. */
export const lookUp = {
  failed: "We can't look that up just now",
  failedText: "Nothing is lost by it. Try again in a moment, or call us.",
  retry: "Try again",
};

/** In place of a form, in a browser that runs no scripts. The phone number and the mail address follow. */
export const withoutScripts = {
  before: "This page needs scripts, and your browser runs none. We do it by hand as well: call",
  or: "or write to",
};

export const home = {
  title: "Supper under one lamp",
  text: "Bread, fire, and whatever the hedge gives. One card, and it fits on one page.",
  book: "Book a table",
  card: "See the card",
  /** One thing at a time, in the middle of the page. */
  creed: `${inWords(chairs)} chairs. One fire, lit at ten in the morning. Nobody hurries you out, and nobody asks twice whether it is good.`,
  few: {
    title: "On the card this week",
    /** The dishes that stand on the first page, by their `id`. */
    dishes: ["bread", "trout", "chicken", "pumpkin", "tart"],
    all: "The whole card",
    home: "Some of it goes home",
  },
  table: {
    title: "Your table is yours",
    text: `For ${inWords(tables.stay / 60).toLowerCase()} hours, from the bread to the last glass. Take one now, and if something comes up, the same link gives it back.`,
    action: "Find a table",
  },
  larder: {
    title: "Nothing from far",
    text: "Except the wine, and we went there to ask.",
  },
  evenings: {
    title: "Evenings that are not like the others",
    all: "All evenings",
  },
};

export const menu = {
  text: "It changes when the garden does. Ask us for anything that isn't here, and we'll say no kindly.",
  courses: "Courses",
  contains: (names: string) => `Contains ${names}.`,
  containsNone: "None of the 14 allergens.",
  traces: (names: string) => `Traces of ${names}.`,
  without: "Is there something you can't eat?",
  chosen: (count: number) => (count === 1 ? "1 thing left out" : `${count} things left out`),
  /** Below the filter. */
  allergy:
    "We name what we put in. Everything is cooked in one small kitchen, so tell us of an allergy when you book, and again when you sit down.",
  print: "Print it on one sheet",
  foot: "Prices are in pounds, with tax. We don't add service.",
  order: "Have it at home",
};

/** What has to be named, as it stands within a sentence of the card. */
export const allergens: Record<Allergen, string> = {
  celery: "celery",
  crustaceans: "crustaceans",
  eggs: "eggs",
  fish: "fish",
  gluten: "gluten",
  lupin: "lupin",
  milk: "milk",
  molluscs: "molluscs",
  mustard: "mustard",
  nuts: "nuts",
  peanuts: "peanuts",
  sesame: "sesame",
  soya: "soya",
  sulphites: "sulphites",
};

/** The fields that a booking and an order share. */
export const guest = {
  name: "Name",
  nameMissing: "Under which name?",
  email: "Email",
  emailMissing: "We need an address to write to.",
  phone: "Phone",
  optional: "if you like",
};

export const order = {
  text: `Cooked when you ask for it, in ${kitchen.cooking} minutes. Fetch it at the door, or we bring it.`,
  add: "Add",
  /** What a screen reader hears instead: which one. */
  addNamed: (dish: string) => `Add ${dish}`,
  added: (dish: string) => `${dish} is in your basket`,
  choose: "How would you like it?",
  basket: "Your basket",
  empty: "Nothing in it yet",
  emptyHint: "The bread is a good beginning.",
  toCheckout: "Go on",
  back: "Back to the dishes",
  from: "from",
  sample:
    "This is a sample. The order stays in your browser, nobody cooks it, and nothing is paid.",
  checkout: {
    title: "Nearly supper",
    way: "How does it reach you?",
    fetch: "I fetch it",
    fetchWhere: "At the door of the house",
    bring: "You bring it",
    bringWhere: (postcodes: string, price: string, freeFrom: string) =>
      `To ${postcodes}, for ${price}. Free from ${freeFrom} on`,
    when: "When?",
    soon: "As soon as it's ready",
    later: "At a time I choose",
    laterWhy: "In the next seven days",
    time: "Time",
    timeChoose: "Choose a time",
    timeMissing: "Which time suits you?",
    street: "House and street",
    streetMissing: "Which door do we knock at?",
    postcode: "Postcode",
    tooFar: (postcodes: string) => `We drive to ${postcodes} only. You can fetch it, though.`,
    who: "Who is it for?",
    phoneWhy: "Only if we can't find the door.",
    tip: "Something for the kitchen?",
    tipNone: "Not today",
    tipWhy: "It goes to those who cooked, all of it.",
    sum: "What it comes to",
    delivery: "The way to you",
    thanks: "For the kitchen",
    pay: (total: string | null) => `Order for ${total ?? "nothing"}`,
    payNote: "You pay when you have it in your hands, by card or in cash.",
    tooLittle: (missing: string) => `${missing} more, and we drive. Or fetch it yourself.`,
    /** Nobody knows then whether it arrived. That it is cooked once is up to your server: see lib/server.ts. */
    failed:
      "No answer came, so we can't tell whether we have your order. Press again: we still cook it only once. Or call us.",
    closed: "The kitchen is closed for the next days.",
  },
  status: {
    looking: "One moment",
    title: (name: string) => `It's on, ${name}`,
    fetch: "Ready at",
    bring: "At your door at",
    minutes: (count: number) => (count === 1 ? "In one minute" : `In ${count} minutes`),
    now: { fetch: "It's ready. Come in, it's warm.", bring: "It should be at your door." },
    steps: {
      taken: "We have your order",
      cooking: "In the kitchen",
      ready: "Ready at the door",
      way: "On its way",
      there: "At your door",
    },
    code: "Your order",
    again: "Order something else",
    keep: "Keep this page open, or come back to it by the same link.",
    lost: "We don't know this order",
    lostText:
      "It may have been made in another browser. The sample keeps orders only where they were made.",
  },
};

export const book = {
  text: `See what is free, up to ${tables.ahead} days ahead. Nothing is paid now, and the same link gives the table back.`,
  people: "How many are you?",
  more: `More than ${tables.most}? Call us, and we push tables together.`,
  day: "Which day?",
  /** Below the days. */
  closed: "A day that can't be pressed is one on which we are closed",
  /** Goes on from there, if there are evenings. The name of their page follows, as a link. */
  orEvening: ", or one of our",
  time: "What time?",
  times: "Times are by the clock of the house.",
  full: "Every table is taken on this day.",
  /** On a day in the row. */
  fullDay: "Full",
  left: (count: number) => (count === 1 ? "last one" : `${count} left`),
  /** Above the button, once a time is chosen. */
  choice: (people: number, day: string, time: string) =>
    `${people === 1 ? "One guest" : `${inWords(people)} guests`}, ${day}, ${time}`,
  none: "Choose a time above",
  next: "Show me the next free day",
  failed: "The free tables couldn't be looked up.",
  who: "Whose table is it?",
  emailWhy: "The link goes there, with which you can move it or give it back.",
  note: "Something we should know",
  noteWhy: "An allergy, a birthday, a pram.",
  take: "Take this table",
  move: "Move it to this time",
  gone: "Somebody was quicker, and that table is gone. Here is what is left.",
  /** It may have arrived all the same. */
  notReached: "No answer came, so we can't tell whether this reached us. Press again, or call us.",
  sample: "This is a sample. The booking stays in your browser, and nobody lays a table for you.",
  kept: {
    looking: "One moment",
    title: "The table is yours",
    moved: "Moved. The table is yours",
    /** Once its time has gone by. */
    past: "The table was yours",
    for: "For",
    guests: (count: number) => (count === 1 ? "1 guest" : `${count} guests`),
    until: "Until",
    code: "Booking",
    link: "Copy the link to this booking",
    calendar: "Into my calendar",
    /** In its place, once the evening has gone by. */
    over: "It has gone by",
    move: "Take another time",
    give: "Give the table back",
    sure: "Give this table back?",
    sureText: "Somebody else can have it then.",
    yes: "Give it back",
    no: "Keep it",
    gone: "The table is free again",
    goneText: "Thank you for telling us. Come another time.",
    again: "Book a table",
    stay: "Leave it as it is",
    lost: "We don't know this booking",
    lostText:
      "It may have been made in another browser. The sample keeps bookings only where they were made.",
  },
};

export const evenings = {
  text: "Now and then we do one thing only, for everybody, at one hour.",
  price: "a guest",
  includes: "With it:",
  until: "until",
  calendar: "Calendar",
  /** In its place, once an evening has ended. */
  over: "Over",
  /** What a screen reader hears: which one. */
  calendarNamed: (name: string, day: string) => `Put ${name} on ${day} into my calendar`,
  write: "Ask for a chair",
  writeNamed: (name: string, day: string) => `Ask for a chair at ${name} on ${day}`,
  /** The first line of the letter. */
  letter: (name: string, day: string) => `A chair at ${name}, ${day}`,
  whole: "The house is closed to others then.",
  /** While content/evenings.ts names none. */
  none: "Nothing is planned just now. We cook all the same.",
};

export const way = {
  text: "Down the lane beside the church, until it smells of smoke. The good kind.",
  hours: "When the fire is lit",
  come: "How to come",
  ways: [
    {
      name: "By train",
      text: "Marlhythe is the last stop. Leave by the river side, and it is nine minutes on foot, over the footbridge and up.",
    },
    {
      name: "On two wheels",
      text: "The river path ends at our yard. Bicycles stand dry under the roof there, beside the wood.",
    },
    {
      name: "By car",
      text: "The lane is too narrow. Leave it at the mill, where it costs nothing after six, and walk four minutes.",
    },
    {
      name: "With wheels or a pram",
      text: "The door has one step, and we have a ramp. Ring, and we lay it. Inside, all is on one floor, the bathroom too.",
    },
  ],
  map: "Open it on a map",
  mapNote: "The map is on OpenStreetMap. Nothing of it is loaded before you press.",
};

export const foot = {
  title: "When, and where",
  hours: "Opening hours",
  reach: "Where we are",
  pages: "Pages",
  closing: `${site.name} is a sample house that doesn't exist. Its name, its street and its numbers are invented.`,
};
