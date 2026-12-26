import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-tabs",
  category: "website-templates",
  family: "feature-showcases",
  title: "Features in Tabs",
  description: "Switch between a few features; each shows its own picture and points.",
  keywords: ["features", "tabs", "product tour", "switcher", "accordion", "showcase"],
  makeItYours: [
    {
      text: "The features stand in `features-tabs-data.tsx`, three to five of them. The `label` stands on the tab, so keep it to a word or two, and let the `title` say what the feature does for people.",
    },
    {
      text: "Give all pictures one shape, 4:3 as here. They are the taller side of the card, so it keeps its height from tab to tab, and nothing below it moves.",
    },
    {
      text: "With `autoAdvance` the features follow each other by themselves, for one round. They wait while the pointer or the focus is on them, and there is a button to stop them. People who read slowly are better off without.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the row of tabs, then into the panel." },
    { keys: "Arrow Left or Arrow Right", action: "Moves to the next tab and shows its feature." },
    { keys: "Home or End", action: "Moves to the first or the last tab." },
    {
      keys: "Enter or Space",
      action: "Opens or closes a part, where they stand one below the other.",
    },
  ],
  accessibility:
    "On a wide page these are tabs, each panel named by its tab. In a narrow one, where a row of tabs would hide those that don't fit, the same features are an accordion whose headings are one level below the title. Both are in the page and only the one that shows is in the accessibility tree; they share what is chosen, so nothing is lost when a phone is turned.",
  motion:
    "The mark moves from tab to tab in 200 ms, and a part of the accordion opens in 200 ms. With reduced motion both happen at once, and `autoAdvance` never starts.",
} as const satisfies Item;
