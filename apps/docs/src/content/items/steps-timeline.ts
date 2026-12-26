import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "steps-timeline",
  category: "website-templates",
  family: "steps",
  title: "How It Works: Down the Page",
  description:
    "The steps of something long, one below the other, each with its share of the whole time.",
  keywords: ["timeline", "process", "how it works", "steps", "project plan", "phases", "roadmap"],
  makeItYours: [
    {
      text: "`time` in `steps-timeline-data.tsx` is what people read, and `span` is what the bar is drawn from: where the step begins and ends, in months, weeks or days. The end of the last one is the whole time.",
      code: '{ time: "Months 4 to 8", span: [3, 8], title: "Soil, stone and walls" }',
    },
    {
      text: "The bars are to scale, or they aren't there: when one step has no `span`, no step has a bar.",
    },
    {
      text: "`needs` says what people have to bring or do. It is what they ask on the telephone, so write it down here.",
    },
    {
      text: "A picture is for a step that has something to show. Steps without one are shorter, and that is right.",
    },
    { text: "`end` is what people have when all is done, with the button. It can be `null`." },
  ],
  accessibility:
    "An ordered list, whose steps have headings. When it happens is text and comes before what happens. The line, its dots and the bars are hidden from screen readers, as the words say the same.",
  motion:
    "The line fills down to where people read. It follows the scrolling by CSS alone, so no script listens. With reduced motion, and on paper, it is filled from the start.",
} as const satisfies Item;
