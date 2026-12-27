import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-strip",
  category: "website-templates",
  family: "feature-basics",
  title: "Features: Strip of Promises",
  description: "Three to five short promises in one line, such as delivery, returns and help.",
  keywords: [
    "trust strip",
    "usp bar",
    "benefits bar",
    "delivery and returns",
    "guarantees",
    "service icons",
    "shop promises",
  ],
  makeItYours: [
    {
      text: "The promises stand in `features-strip-data.tsx`. Put the fact in the first line: “60 days to send it back” says more than “Easy returns”. `text` below it takes the condition, and `href` leads to the page where all of it stands.",
      code: '{ icon: <Undo2Icon />, title: "60 days to send it back", text: "Free of charge", href: "/returns" }',
    },
    {
      text: '`look="framed"` puts them in a box, and `tone="muted"` on a quiet band. Under a header or a picture that fills the width they need neither.',
      code: '<FeaturesStrip look="framed" />',
    },
    {
      text: "`compact` puts two side by side on a phone and leaves the second lines out there, for a page whose goods should begin soon.",
      code: "<FeaturesStrip compact />",
    },
    {
      text: "The name of the section is there for screen readers alone. `titled` shows it above the promises.",
      code: '<FeaturesStrip title="Good to know" titled />',
    },
    {
      text: "For more than a line of text to each, take Features in a Grid.",
    },
  ],
  accessibility:
    "A region with a name that isn't seen, and in it a list, so a screen reader says how many promises there are. Their names are strong text and no headings, as nothing stands below them. A promise with a page is one link that holds both of its lines, and is at least 44 pixels high.",
  motion: "None.",
} as const satisfies Item;
