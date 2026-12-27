import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "testimonials-carousel",
  category: "website-templates",
  family: "testimonials-moving",
  title: "Testimonials: Slides",
  description: "Quotes to go through one after another, with arrows, a count and swiping.",
  keywords: [
    "testimonials",
    "carousel",
    "slider",
    "quotes",
    "reviews",
    "customers",
    "social proof",
  ],
  makeItYours: [
    {
      text: "The quotes stand in `testimonials-carousel-data.tsx`. Ours praise nobody: each says whom to ask next, and carries the word Sample until you delete its line `sample: true`. Print only what somebody said, with their leave.",
    },
    {
      text: "Put the strongest one first: many people never go on to the second. With more than eight, Testimonials in a Grid is easier to read through.",
    },
    {
      text: 'The look `"one"` shows a single quote in large type, and the portraits of all people lead to the others. Give each person a `picture` for it, else the initials stand there.',
      code: '<TestimonialsCarousel look="one" />',
    },
    {
      text: "It never moves by itself, and there is no switch for it: a quote that leaves while somebody reads it is worse than none.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes to the arrows, then to the row of quotes." },
    { keys: "Left and Right arrow", action: "In the row: the quote before and the next one." },
    { keys: "Home and End", action: "In the row: the first and the last quote." },
  ],
  accessibility:
    "It is a region with the role description carousel, and each quote a group called “2 of 7”. After a press on an arrow the new place is read out. An arrow at the end stays where it is and says that it can't be used, so the focus isn't lost. In the look with portraits these are buttons with the name of the person, and the current one is marked. Without scripts all quotes can be reached.",
} as const satisfies Item;
