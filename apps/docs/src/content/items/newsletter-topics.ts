import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "newsletter-topics",
  category: "website-templates",
  family: "newsletter",
  title: "Newsletter: Choose What Comes",
  description: "Several letters to choose from, the month that they make, and one address for all.",
  keywords: [
    "newsletter preferences",
    "email preferences",
    "subscription centre",
    "manage newsletters",
    "topics",
    "unsubscribe",
  ],
  makeItYours: [
    {
      text: "Each letter has its days in a month of four weeks, from 0 for the first Monday to 27 for the last Sunday. The sum of the mails and the picture of the month are worked out from them. One without a fixed day says so in `besides`.",
    },
    {
      text: "A link from elsewhere may choose for people: `?letter=kitchen`, or `?letter=kitchen,puzzles`. Nothing else is ticked before they have done it.",
    },
    {
      text: "The same section changes a choice. Pass whose letters they are and which, and it saves instead of asking for an address, with a button beside it that ends all of them.",
      code: '<NewsletterTopics title="Your letters" email="ines@example.com" chosen={["sunday", "kitchen"]} />',
    },
    {
      text: "A letter that can't be chosen now has the reason in `closed`.",
    },
    {
      text: "Both requests are samples and send nothing. Put your own into `subscribe` and `save` in `newsletter-topics-choice.tsx`, then take `sample` out of the labels.",
    },
  ],
  keyboard: [
    { keys: ["Tab"], does: "Moves through the letters and the links to the last of each." },
    { keys: ["Space"], does: "Chooses the letter, or takes it away again." },
  ],
  accessibility:
    "The letters are checkboxes in a named group, each with how often it comes as part of its name. The sum is a polite status, and the picture of the month only repeats it. A press on the button with nothing chosen leads to the letters and says what is missing.",
} as const satisfies Item;
