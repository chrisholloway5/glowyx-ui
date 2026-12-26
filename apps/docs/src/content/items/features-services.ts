import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-services",
  category: "website-templates",
  family: "feature-details",
  title: "Features: Services List",
  description: "What a business offers, one wide row each with a price from and a link.",
  keywords: ["services", "price list", "agency", "trades", "offer", "what we do", "consulting"],
  makeItYours: [
    {
      text: "The services stand in `features-services-data.tsx`. A price is a sum, the least of several with `from: true`, or words such as “On request”. Without one the row has none.",
      code: '{ id: "gardens", name: "Whole gardens", price: { amount: 14800, from: true }, href: "/services/gardens" }',
    },
    { text: "`currency` and `locale` stand there once for all sums." },
    {
      text: "Each `id` is a place in the page's address, so you can send somebody a link such as `/services#gardens`. Keep an id when you change the name.",
    },
    {
      text: "With an `href` the whole row opens it. Without one it is a plain row, which is right when the page says all there is.",
    },
    {
      text: "The last line is for whoever found nothing. It brings more letters than any row above it: say what you would like to be asked.",
    },
  ],
  accessibility:
    "A list, whose names are headings. A link is called by its service alone and has the price as its description, so a list of the page's links stays short. The arrows are hidden from screen readers. On a phone the price stands beside the name, and below it where the name needs the room.",
  motion:
    "Under the mouse the row's ground lights up and its arrow moves a little, in reading direction. With reduced motion both are there at once.",
} as const satisfies Item;
