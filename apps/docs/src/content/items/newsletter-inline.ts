import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "newsletter-inline",
  category: "website-templates",
  family: "newsletter",
  title: "Newsletter: One Line",
  description: "What comes, how often and on which day, with the email field beside it.",
  keywords: ["newsletter signup", "email signup", "subscribe form", "mailing list", "inline form"],
  makeItYours: [
    {
      text: "The day of the next letter stands in `rhythm`. Change it with every letter, or leave `next` out, and the leaf of the calendar goes with it. How often it comes can't be left out: it is the first thing that people want to know.",
      code: '<NewsletterInline rhythm={{ often: "Every Thursday", length: "Three minutes" }} />',
    },
    {
      text: "The form is a sample and sends nothing. Put your own request into `subscribe` in `newsletter-inline-sample.ts`, then take `sample` out of the labels.",
    },
    {
      text: "Pass `consent` with a sentence if people have to tick a box first. The button can be pressed all the same, and says what is missing.",
      code: '<NewsletterInline consent="Send me the letter. I can end it with every one." />',
    },
    {
      text: "Three looks: `line` stands between two rules, `panel` on a quiet ground, and `centered` in one narrow column.",
      code: '<NewsletterInline look="panel" />',
    },
  ],
  accessibility:
    "The day is one date to a screen reader, and three words only to the eye. The note belongs to the field, a mistake leads the focus back to it, and the answer takes the focus once it is there. The section keeps its height through all of that.",
} as const satisfies Item;
