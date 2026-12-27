export interface Service {
  /** Its own place in the page's address: `/services#gardens`. */
  id: string;
  name: string;
  /** One or two sentences: what people have at the end, not how good you are. */
  text?: string;
  /** Two or three things that the price holds, in a word or two each. */
  includes?: readonly string[];
  /**
   * A sum, or words such as "On request". `from` says that it is the least it costs. Leave it out where a
   * price would only raise questions.
   */
  price?: { amount: number; from?: boolean } | string;
  /** Its own page, or the form with this service chosen. Without one the row is no link. */
  href?: string;
}

/** Sillmoor, the studio on all pages of this kind, and its prices are made up. */
export const text = {
  title: "Five things we are asked for",
  description:
    "A price is for the drawing and for us on the site. Stone, timber and plants are bought in your name.",
};

/** At the end of the title's line, or `null`. */
export const contact: { label: string; href: string } | null = {
  label: "Tell us about the place",
  href: "#contact",
};

/** What to do when nothing fits, below the last row, or `null`. */
export const other: { text: string; label: string; href: string } | null = {
  text: "Something that isn't here? A bandstand wasn't either.",
  label: "Ask us",
  href: "#ask",
};

/** The currency of all sums. */
export const currency = "EUR";
/** The language of the sums. */
export const locale = "en-US";

export const labels = {
  /** Stands before the least that something costs. */
  from: (price: string) => `From ${price}`,
};

/** Three to nine, those people ask for most first. */
export const services: readonly Service[] = [
  {
    id: "gardens",
    name: "Whole gardens",
    text: "From the first walk across the lawn to the day the last tree is in. You get one plan, one list of plants and one person who answers.",
    includes: ["Survey", "Planting plan", "Two seasons of visits"],
    price: { amount: 14800, from: true },
    href: "#whole-gardens",
  },
  {
    id: "rooms",
    name: "Rooms with a garden in view",
    text: "We move a door, widen a window or take a wall out, so that the green begins at the kitchen table.",
    includes: ["Measured drawings", "Permits", "Builder found"],
    price: { amount: 9200, from: true },
    href: "#rooms-with-a-view",
  },
  {
    id: "furniture",
    name: "Things to sit on",
    text: "Benches, tables and one very long shelf, made in our own shop for the spot where they will stand.",
    includes: ["Drawn for the spot", "Oak or ash"],
    price: { amount: 780, from: true },
    href: "#things-to-sit-on",
  },
  {
    id: "public",
    name: "Squares, quays and schoolyards",
    text: "For towns and schools. We ask the people who cross the place every day, and we show them what we heard.",
    includes: ["Two open evenings", "Tender papers"],
    price: "By tender",
    href: "#squares-and-quays",
  },
  {
    id: "second-opinion",
    name: "A second opinion",
    text: "Two hours on the spot with somebody who has no share in the answer, and a page of notes the next day.",
    includes: ["Within 80 km of Ghent"],
    price: { amount: 240 },
    href: "#second-opinion-visit",
  },
];
