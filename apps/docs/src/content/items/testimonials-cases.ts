import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "testimonials-cases",
  category: "website-templates",
  family: "testimonials-evidence",
  title: "Customer Stories",
  description:
    "Stories of customers as cards: who, what was done, one result, and the way to read it.",
  keywords: [
    "case studies",
    "customer stories",
    "success stories",
    "social proof",
    "references",
    "portfolio of clients",
    "results",
  ],
  makeItYours: [
    {
      text: "The stories stand in `testimonials-cases-data.tsx`. A title says what happened: a verb, a number and the means. Ours are made up and carry the word Sample until you delete their line `sample: true`. Print only what a customer has agreed to and can show.",
    },
    {
      text: "Of each three stories one is large, at the start and at the end in turn. Two that are left share a row, and one alone takes all of it, so any number leaves no hole.",
    },
    {
      text: "On a wide page only the large card shows its picture. On a tablet and a phone each has its own.",
    },
    {
      text: "`filters` are links with an address, so somebody can send “stories about schools”. The page behind them passes the stories of that trade, and marks its link.",
      code: '<TestimonialsCases stories={ofTrade} filters={[{ label: "All", href: "/work" }, { label: "Schools", href: "/work?trade=schools", current: true }]} />',
    },
  ],
  accessibility:
    "The cards are a list of articles, each with a heading one level below the section's. The whole card can be pressed, and holds one link, whose name is the title, so it also opens in a new tab as any link does. Pictures are for the eye only. Before each customer's name a screen reader hears that it is one.",
} as const satisfies Item;
