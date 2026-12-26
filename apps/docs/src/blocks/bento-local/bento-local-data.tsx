import { type PlaceFacts, SamplePicture, type Weekday } from "glowyx-ui";
import type { ReactNode } from "react";

export const text = {
  title: "The Low Door, at a glance",
  description: "Coffee, soup and somewhere dry to wait for the bus.",
};

/** One record for the hours, the address, the phone and the way. Holidays are `overrides` of its hours. */
export const place: PlaceFacts = {
  name: "The Low Door",
  kind: "restaurant",
  url: "https://lowdoor.example/",
  phone: "+44 1632 960 144",
  address: { lines: ["4 Mill Lane"], city: "Brindlemoor", postcode: "ZZ4 2LD", country: "GB" },
  hours: {
    timeZone: "Europe/London",
    week: {
      2: [{ start: "08:00", end: "17:00" }],
      3: [{ start: "08:00", end: "17:00" }],
      4: [{ start: "08:00", end: "21:30" }],
      5: [{ start: "08:00", end: "17:00" }],
      6: [{ start: "09:00", end: "17:00" }],
    },
    overrides: [{ date: "2027-03-26", spans: [], label: "Good Friday" }],
  },
};

export const locale = "en-GB";
export const currency = "GBP";

/** A moment that stands still, so that our sample is always open. Delete it, and the reader's clock counts. */
export const at: string | null = "2027-03-18T12:10:00Z";

export interface Offer {
  title: string;
  text?: string;
  /** In the currency's own unit: 5.8. */
  price?: number;
}

/** What there is on each day, from 0 (Sunday) to 6. On a day without one the next day's stands there, with its name. */
export const offers: { readonly [Day in Weekday]?: Offer } | null = {
  2: { title: "Leek and mustard soup", text: "With rye bread and salted butter", price: 5.8 },
  3: { title: "Smoked haddock chowder", text: "With a poached egg", price: 7.2 },
  4: { title: "Split pea soup", text: "With mint oil and rye bread", price: 5.8 },
  5: { title: "Tomato and barley soup", text: "With a cheese scone", price: 6.4 },
  6: { title: "Whatever the market had", text: "Ask at the counter after ten", price: 6 },
};

/** How people get in, and where they leave what they came with. */
export const access: { title: string; text: string } | null = {
  title: "No step at the door",
  text: "The door is wide enough for a wheelchair, and so is the washroom. Bicycles stand in the yard.",
};

/** The large picture, and the small one. Any element that says what is on it. */
export const pictures: readonly ReactNode[] = [
  <SamplePicture key="room" scene="table" label="A wooden table by the window, laid for two" />,
  <SamplePicture
    key="street"
    scene="street"
    label="Mill Lane with its lamp and the old lime tree"
  />,
];

export interface SmallPlan {
  /** The width and the height of the drawing. 10 of its units are 1rem on the page. */
  size: readonly [width: number, height: number];
  /** Where your door is on it. */
  door: readonly [x: number, y: number];
  /** The blocks between the streets, as one path. */
  blocks: string;
  green?: string;
  /** A river as a line, with its width. */
  water?: string;
  waterWidth?: number;
  bridges?: string;
}

/** A small plan of your streets. Ours is made up. */
export const plan: SmallPlan | null = {
  size: [480, 300],
  door: [228, 113],
  blocks: [
    "M0 0L83 0L75 59L0 60ZM101 0L146 0L140 58L93 59ZM233 0L306 0L308 54L238 57Z",
    "M434 0L480 0L480 48L430 51ZM0 78L75 77L70 107L0 106ZM93 77L140 76L137 107L88 107Z",
    "M158 76L220 75L224 110L155 107ZM238 75L308 72L309 113L242 110Z",
    "M326 72L412 69L406 119L327 113ZM430 69L480 66L480 123L424 119ZM0 124L70 125L61 178L0 176Z",
    "M88 125L137 125L132 170L79 178ZM155 125L224 128L228 163L150 170Z",
    "M242 128L309 131L310 161L246 163ZM327 131L406 137L403 163L328 161Z",
    "M424 137L480 141L480 166L421 163ZM0 263L54 266L48 300L0 300ZM72 269L126 277L122 300L66 300Z",
    "M144 278L234 275L239 300L140 300ZM252 273L311 265L312 300L257 300Z",
    "M329 262L397 255L393 300L330 300ZM415 254L480 257L480 300L411 300Z",
  ].join(""),
  green: "M164 0L215 0L220 57L158 58ZM324 0L416 0L412 51L326 54Z",
  water:
    "M0 215C10 217 40 224 60 228C80 232 100 235 120 237C140 239 160 240 180 240C200 240 220 238 240 236C260 234 280 231 300 228C320 225 340 221 360 219C380 217 400 215 420 215C440 215 470 218 480 218",
  waterWidth: 52,
  bridges: "M70 187L60 275M319 181L321 269",
};

export const labels = {
  hours: "Opening hours",
  /** The links have the number and the street in their names. */
  ring: "Ring us",
  ringNamed: (phone: string) => `Ring ${phone}`,
  way: "Find us",
  wayNamed: (street: string) => `Directions to ${street}`,
  today: "Today",
  /** Before what there is on another day, and before anybody knows which day it is. */
  onDay: (day: string) => `On ${day}`,
  everyDay: "Every day",
  anyOffer: "Something new each day",
  /** The words of the opening hours: see OpeningHours. */
  open: (time: string, day?: string) =>
    day ? `Open, closes ${day} at ${time}` : `Open, closes at ${time}`,
  closesSoon: (time: string) => `Closes soon, at ${time}`,
  opens: (time: string, day?: string) =>
    day ? `Closed, opens ${day} at ${time}` : `Closed, opens at ${time}`,
  closed: "Closed",
  /** Behind the time, for a reader whose clock shows another one. */
  localTime: "local time",
  closedDay: "Closed",
  to: "to",
  /** Days in a row with the same hours. */
  range: (start: string, end: string) => `${start} to ${end}`,
};
