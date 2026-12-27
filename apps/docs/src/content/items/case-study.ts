import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "case-study",
  title: "Case Study",
  description:
    "A customer's story as a page: the facts, the problem, what was done, what came of it.",
  category: "website-templates",
  family: "stories",
  trades: ["agency"],
  keywords: [
    "customer story",
    "success story",
    "project page",
    "portfolio case",
    "client reference",
    "results page",
  ],
  makeItYours: [
    {
      text: "The whole story stands in `case-study-data.tsx`. Make one such file for each customer, and give its parts to the section as props:",
      code: 'import * as bakery from "./bakery-data";\n\n<CaseStudy {...bakery.text} customer={bakery.customer} results={bakery.results} facts={bakery.facts} chapters={bakery.chapters} />',
    },
    {
      text: "A result says what was measured and against what. Without `basis` it is a claim, and the console says so while you develop. Without results the band is gone, and nobody misses it.",
      code: '{ value: "−40%", label: "less water", basis: "July 2025 against July 2023, from the meter" }',
    },
    {
      text: "Names are worth more than praise: say who did the work and who may be rung up. Somebody who doesn't want to be named gets no `name` and no `logo`, only `about`: “A bakery in the north”.",
    },
    {
      text: "Links to a chapter are sent around, so keep each `id` when you change its title.",
      code: "https://sillmoor.example/work/school-yard#what-came-of-it",
    },
    {
      text: "`film` takes the place of the picture and is shown whole. It starts when people press it:",
      code: '<CaseStudy film={<video controls preload="none" poster="/yard.webp" src="/yard.mp4" />} />',
    },
    {
      text: "Print it: it fits two sheets, for the table in a meeting. `paper` is the line at its end, with the address of the page and whom to ask.",
    },
  ],
  accessibility:
    "It is an article with one `h1`, or what `headingLevel` says, and the chapters one level below. Results and facts are description lists with names of their own; the quote is a figure with its source. On a phone the facts stay open, since they hold the names and numbers people come for. The line of chapters shows on wide windows alone.",
} as const satisfies Item;
