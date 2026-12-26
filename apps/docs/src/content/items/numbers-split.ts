import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "numbers-split",
  category: "website-templates",
  family: "numbers",
  title: "Numbers: With a Story",
  description:
    "A few figures with a sentence each, beside the words that say why these are counted.",
  keywords: ["stats", "key figures", "results", "impact", "about us", "numbers", "annual report"],
  makeItYours: [
    {
      text: "The figures stand in `numbers-split-data.tsx`. `value` is a number and never a text, so it is written as the page's language has it. With `of` it is a part of something: “43 of 46” can be checked, and 93% can't.",
      code: '{ label: "places are used the way they were drawn", value: 43, of: 46 }',
    },
    {
      text: "The sentence of each says how it was counted, and over what time. A figure without one is only a claim.",
    },
    {
      text: "A `value` of `null` reads “Not counted yet”. That is better than a 0, and better than a figure that somebody guessed.",
    },
    {
      text: "Of three or five figures the first stands alone and large. With `lead={false}` all have one size.",
      code: "<NumbersSplit lead={false} />",
    },
    { text: "`picture` stands below the words, on a wide page at the end of the figures." },
  ],
  accessibility:
    "The words come first, then a description list: a screen reader hears what is counted, the number with its unit, and the sentence. The size of a number follows its length, so a long one isn't cut in a narrow place or at 200% text.",
  motion:
    "None. People are reading beside it, and a number that counts up can't be read while it does.",
} as const satisfies Item;
