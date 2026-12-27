import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "numbers-row",
  category: "website-templates",
  family: "numbers",
  title: "Numbers in a Row",
  description: "Two to five large figures side by side, each with what it counts.",
  keywords: [
    "stats section",
    "key figures",
    "metrics",
    "counter",
    "statistics",
    "facts and figures",
    "social proof",
  ],
  makeItYours: [
    {
      text: "The figures stand in `numbers-row-data.tsx`. `value` is a number and never a text, so it is written as the page's language has it. A label goes on from its number: “lockers, open day and night”.",
      code: '{ label: "on foot to the nearest one", value: 6, format: { style: "unit", unit: "minute" } }',
    },
    {
      text: "`note` says since when, or who counted. A number that people can check is worth more than a larger one.",
    },
    {
      text: "`locale` in the data file is the language of the numbers. Set it to that of your page.",
    },
    {
      text: "`animate` counts each number up once, when it comes into view. The final numbers are in the server's HTML either way.",
      code: "<NumbersRow animate />",
    },
    {
      text: "With `title={null}` the figures stand alone and belong to the section above them.",
      code: "<NumbersRow title={null} />",
    },
  ],
  accessibility:
    "A description list. A screen reader hears what is counted and then the number, once and in full: “31 million” and “98.2 percent”, not “31M”. Without a title the section is no region, as it would have no name. The size of the numbers follows the widest one, so none is cut in a narrow place or at 200% text.",
  motion:
    "None by default. With `animate` each number counts up once, in 1.4 seconds. With reduced motion it is there at once.",
} as const satisfies Item;
