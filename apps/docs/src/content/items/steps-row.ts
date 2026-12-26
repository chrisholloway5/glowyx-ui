import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "steps-row",
  category: "website-templates",
  family: "steps",
  title: "Steps in a Row",
  description: "Three to five numbered steps on one line, each with the time that it takes.",
  keywords: [
    "how it works",
    "process",
    "timeline",
    "three steps",
    "stepper",
    "onboarding",
    "workflow",
  ],
  makeItYours: [
    {
      text: "The steps stand in `steps-row-data.tsx`. Their numbers come from the order, so a step put between two others needs no counting.",
    },
    {
      text: "`time` stands on the line. Say what people ask themselves first: “2 minutes”, “Within 48 hours”. Leave it out where you can't promise one.",
    },
    {
      text: "`current` marks the step that somebody has reached, such as on the page after an order.",
      code: "<StepsRow current={2} />",
    },
    {
      text: "Give every step a `picture` or none. They stand above the line on a wide page, and below the text on a phone.",
    },
    {
      text: "The button stands under the last step, where people know enough to press it. Without one pass `action={null}`.",
    },
  ],
  accessibility:
    "An ordered list with a heading in each step. The number is the list's own, so the drawn one is hidden from a screen reader and nobody hears it twice. The marked step says “You are here” in words and has `aria-current`, as its colour alone would say nothing to many. In forced colours it has a thicker ring.",
  motion: "None.",
} as const satisfies Item;
