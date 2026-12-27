/** Who the shop is and how it sells. Amounts are text, so that no cent gets lost on the way. */

/** Words, numbers, days and prices are written as they are here. */
export const locale = "en-GB";
/** The shop's own clock: when its day ends, and when a parcel leaves. */
export const timeZone = "Europe/London";

export type DepartmentId = "sweep" | "wash" | "dry" | "carry" | "mend";

export interface Department {
  id: DepartmentId;
  /** One word: it stands in the menu, and in large letters on the wall. */
  name: string;
  /** What hangs there, in a sentence. */
  text: string;
  /** What the wall is painted with, by day and by night. Dark words stand on the first, light ones on the second. */
  wall: { day: string; night: string };
  /** The article that stands for all of them, where a department is one picture. */
  sign: string;
  /** Its picture in the menu on a phone: a file in public/. */
  thumb: string;
  /**
   * What people come for: the lines of the menu. Each is a search on this wall, so `search` is a word that stands in
   * the name of its articles or in their `also`.
   */
  jobs: readonly { label: string; search: string }[];
}

/** The walls of the shop, in the order in which one walks along them. */
export const departments: readonly Department[] = [
  {
    id: "sweep",
    name: "Sweep",
    text: "Brooms, brushes and whatever else goes after dust.",
    wall: { day: "#e8c264", night: "#453613" },
    sign: "kitchen-broom",
    thumb: "/goods/kitchen-broom-beech-near.svg",
    jobs: [
      { label: "Floors", search: "floor" },
      { label: "Yards and lawns", search: "leaves" },
      { label: "Stairs and tables", search: "stairs" },
      { label: "Ceilings", search: "ceiling" },
      { label: "Carpets", search: "rug" },
    ],
  },
  {
    id: "wash",
    name: "Wash",
    text: "Enamel that holds water, soap that is only soap, and brushes that don't mind either.",
    wall: { day: "#a5c9da", night: "#1d3a48" },
    sign: "enamel-bucket",
    thumb: "/goods/enamel-bucket-white-wall.svg",
    jobs: [
      { label: "Laundry", search: "laundry" },
      { label: "Dishes", search: "dishes" },
      { label: "Hands", search: "hand" },
      { label: "Bottles and vases", search: "vase" },
      { label: "Floors", search: "floor" },
    ],
  },
  {
    id: "dry",
    name: "Dry",
    text: "Lines, pegs, linen, and a clothes horse that outlives the clothes.",
    wall: { day: "#ecb9a6", night: "#4a2d25" },
    sign: "peg-bag",
    thumb: "/goods/peg-bag-natural-wall.svg",
    jobs: [
      { label: "Laundry", search: "laundry" },
      { label: "Dishes", search: "dish" },
      { label: "Wet floors", search: "wiping" },
    ],
  },
  {
    id: "carry",
    name: "Carry",
    text: "Baskets, bags and boxes, for everything that has to go from here to there.",
    wall: { day: "#b9cb98", night: "#2d3b20" },
    sign: "market-basket",
    thumb: "/goods/market-basket-wall.svg",
    jobs: [
      { label: "Shopping", search: "shopping" },
      { label: "Laundry", search: "washing" },
      { label: "Firewood", search: "firewood" },
      { label: "The garden", search: "harvest" },
      { label: "Bottles", search: "wine" },
    ],
  },
  {
    id: "mend",
    name: "Mend",
    text: "For what is worn, torn, dull or loose. Cheaper than new, and more fun.",
    wall: { day: "#cbbedb", night: "#372e47" },
    sign: "jute-twine",
    thumb: "/goods/jute-twine-jute-wall.svg",
    jobs: [
      { label: "Clothes and socks", search: "sewing" },
      { label: "Wood and leather", search: "leather" },
      { label: "Parcels and beans", search: "parcel" },
      { label: "Presents", search: "gift" },
    ],
  },
];

/** The wall where everything stands: plain plaster. */
export const plaster: Department["wall"] = { day: "#eadfc8", night: "#322c22" };

export type MakerId = "edda" | "ivo" | "marten" | "oskar" | "runa" | "tilde" | "jonna" | "house";

/** Who makes what we sell. Six workshops and a ropewalk, none further than a day by van. */
export const makers: Readonly<Record<MakerId, { name: string; trade: string }>> = {
  edda: { name: "Edda", trade: "brush binder" },
  ivo: { name: "Ivo", trade: "basket maker" },
  marten: { name: "Marten", trade: "turner and joiner" },
  oskar: { name: "Oskar", trade: "tinsmith" },
  runa: { name: "Runa", trade: "soap boiler" },
  tilde: { name: "Tilde", trade: "weaver" },
  jonna: { name: "Jonna", trade: "ropemaker" },
  house: { name: "Our own", trade: "written at the counter" },
};

export type Currency = "GBP" | "EUR" | "CHF" | "SEK" | "JPY";

/** The currency in which the prices of the goods are written, in content/shelves. */
export const ownCurrency: Currency = "GBP";

/**
 * How a price becomes one in another currency: times `rate`, and then to the next `step`, so that it looks like a
 * price and not like a sum. The rate is yours to set and changes when you change it, not every hour. For a price
 * that should be another one, give the article its own in `prices`.
 */
export const currencies: Readonly<Record<Currency, { rate: string; step: string }>> = {
  GBP: { rate: "1", step: "0.10" },
  EUR: { rate: "1.18", step: "0.10" },
  CHF: { rate: "1.14", step: "0.50" },
  SEK: { rate: "13.10", step: "1.00" },
  JPY: { rate: "205", step: "10" },
};

export type CountryCode = "GB" | "IE" | "DE" | "AT" | "FR" | "NL" | "CH" | "SE" | "JP";

/** One way for a parcel to come. Its prices are in the currency of the country it goes to. */
export interface DeliveryWay {
  id: "parcel" | "van" | "fetch";
  title: string;
  note: string;
  price: string;
  /** From this sum of goods on it costs nothing. */
  freeFrom?: string;
  /** Working days on the way, the fewest and the most. */
  days: readonly [from: number, to: number];
}

export interface Country {
  code: CountryCode;
  name: string;
  /** Its name within a sentence, where that is another one. */
  called?: string;
  currency: Currency;
  /** In per cent. All prices are shown with it. Rates change: ask whoever does your books. */
  tax: Readonly<Record<"standard" | "books", number>>;
  ways: readonly DeliveryWay[];
}

const parcel = (
  price: string,
  freeFrom: string,
  days: DeliveryWay["days"],
  note = "By parcel post, with a number to follow it",
): DeliveryWay => ({ id: "parcel", title: "Parcel", note, price, freeFrom, days });

/** Where we send to. The first one is where the shop is, and what a new visitor sees. */
export const countries: readonly [Country, ...Country[]] = [
  {
    code: "GB",
    name: "United Kingdom",
    called: "the United Kingdom",
    currency: "GBP",
    tax: { standard: 20, books: 0 },
    ways: [
      parcel("4.50", "60.00", [1, 2]),
      {
        id: "van",
        title: "Before noon",
        note: "By van, on the first working day after it leaves",
        price: "9.50",
        days: [1, 1],
      },
      {
        id: "fetch",
        title: "Fetch it at the shop",
        note: "We keep it at the counter for ten days",
        price: "0.00",
        days: [1, 1],
      },
    ],
  },
  {
    code: "IE",
    name: "Ireland",
    currency: "EUR",
    tax: { standard: 23, books: 0 },
    ways: [parcel("9.90", "120.00", [3, 5])],
  },
  {
    code: "DE",
    name: "Germany",
    currency: "EUR",
    tax: { standard: 19, books: 7 },
    ways: [parcel("11.90", "140.00", [3, 5])],
  },
  {
    code: "AT",
    name: "Austria",
    currency: "EUR",
    tax: { standard: 20, books: 10 },
    ways: [parcel("11.90", "140.00", [3, 6])],
  },
  {
    code: "FR",
    name: "France",
    currency: "EUR",
    tax: { standard: 20, books: 5.5 },
    ways: [parcel("11.90", "140.00", [3, 5])],
  },
  {
    code: "NL",
    name: "Netherlands",
    called: "the Netherlands",
    currency: "EUR",
    tax: { standard: 21, books: 9 },
    ways: [parcel("11.90", "140.00", [2, 4])],
  },
  {
    code: "CH",
    name: "Switzerland",
    currency: "CHF",
    tax: { standard: 8.1, books: 2.6 },
    ways: [parcel("18.00", "200.00", [5, 8], "By parcel post. We see to the customs.")],
  },
  {
    code: "SE",
    name: "Sweden",
    currency: "SEK",
    tax: { standard: 25, books: 6 },
    ways: [parcel("159.00", "1800.00", [4, 7])],
  },
  {
    code: "JP",
    name: "Japan",
    currency: "JPY",
    tax: { standard: 10, books: 10 },
    ways: [parcel("3800", "45000", [7, 12], "By air. We see to the customs.")],
  },
];

/** What is ordered on a working day before this time, by the shop's clock, leaves on the same day. */
export const leavesUntil = "14:00";

/** Days on which nothing leaves, besides Saturdays and Sundays. Put in those of the next year in time. */
export const closedDays: readonly string[] = [
  "2026-12-25",
  "2026-12-28",
  "2027-01-01",
  "2027-03-26",
  "2027-03-29",
  "2027-05-03",
  "2027-05-31",
  "2027-08-30",
  "2027-12-27",
  "2027-12-28",
];

/** How long somebody may send something back, counted from the day it came. */
export const returnDays = 30;

/** How many days a browser keeps what this shop has it remember. The page about privacy says so too. */
export const keptDays = { country: 365, basket: 90, orders: 365, sent: 7 };

/** The most of one kind in one order. More goes by letter: that is a different price anyway. */
export const mostOfOne = 12;

/** Something is called new for so many days after its `since`. */
export const newForDays = 60;

/**
 * How goods stand in the lists. "boards" needs pictures with a clear ground, cut close to the thing, and the
 * measures of each article. With photographs that have a background take "cards".
 */
export const shelvesLook: "boards" | "cards" = "boards";

/**
 * So many goods of a wall are sent with its page. Of a longer wall the rest is fetched once the page is there, so that
 * nobody waits for a thousand things before they see the first one.
 */
export const inThePage = 240;
