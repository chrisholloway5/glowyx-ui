import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "logos-row",
  category: "website-templates",
  family: "logos",
  title: "Logos in a Row",
  description: "A quiet row of customer or partner marks under a short sentence.",
  keywords: ["logos", "customers", "partners", "social proof", "brands", "trusted by"],
  makeItYours: [
    {
      text: "Our customers are invented, so each says `sample: true`, and the word Sample stands beside the sentence as long as one does. Put your own in place of the whole lines, and only those who agreed to stand here.",
    },
    {
      text: "The marks stand in `logos-row-data.tsx` as elements. Put an `img` or an inline SVG in place of each `SampleLogo`, with the company's name as its `alt`. Three to eight look right: on a wide page up to six stand in one row, seven and eight in two. A phone puts as many in a row as fit, each at its own width.",
      code: '{ name: "Osterfen", logo: <img src="/logos/osterfen.svg" alt="Osterfen" className="h-7 w-auto" /> }',
    },
    {
      text: "Marks of one height look uneven: a round sign seems small beside a long name. Give a round one a little more height and a wide one a little less, until they look alike from a step away.",
    },
    {
      text: 'The samples take the text\'s colour, so they are right in dark mode. For files, show a light one there: `className="dark:hidden"` on one and `"hidden dark:block"` on the other. Don\'t make them paler with opacity, as they then can\'t be seen by everybody.',
    },
    {
      text: 'With `look="beside"` the sentence stands at the start of two rows. An `href` makes a mark a link, to what this customer says of you.',
    },
  ],
  accessibility:
    'The marks are a list named by the sentence above them, and each says its company\'s name. A mark that is a link says where it goes too, such as "Osterfen, read their story", and is at least 44 px high. The section has no heading of its own, so it adds no landmark.',
} as const satisfies Item;
