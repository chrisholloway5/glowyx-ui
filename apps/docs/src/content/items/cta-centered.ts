import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cta-centered",
  category: "website-templates",
  family: "calls-plain",
  title: "Centred Call to Action",
  description: "One sentence and one button in a panel in the middle: the usual end of a page.",
  keywords: ["call to action", "cta", "banner", "sign up", "get started", "conversion"],
  makeItYours: [
    {
      text: "The words stand in `cta-centered-data.tsx`, and each is a prop as well. Let the title say what happens next rather than ask whether people are ready: a result and its time, the first step, or the end of a nuisance.",
    },
    {
      text: '`look` is the ground: `"primary"` for the end of a page, `"muted"` in the middle of one, `"inverse"` for a dark panel, and `"open"` for none. Buttons, links and focus rings take the colours that go with it.',
    },
    {
      text: "Children take the place of the buttons, such as a form with one field:",
      code: '<CtaCentered look="muted">\n  <form className="flex gap-2">…</form>\n</CtaCentered>',
    },
  ],
  accessibility:
    "A section named by its title, an h2. Its two ways on differ by weight and by words, not by colour alone. Text on the primary colour takes that colour's own foreground, also the sentence and the small line. In forced colours the panel has a border, since its ground is gone.",
} as const satisfies Item;
