import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-grid",
  category: "website-templates",
  family: "feature-basics",
  title: "Features in a Grid",
  description: "Three to nine short features with an icon each, in a calm grid.",
  keywords: ["features", "grid", "icons", "benefits", "overview", "three columns"],
  makeItYours: [
    {
      text: "The features stand in `features-grid-data.tsx`, each with an icon of lucide-react or any `svg`. Write in two lines what somebody no longer does by hand.",
    },
    {
      text: "Name a link after its feature. Without a `link` in any of them the rows close up.",
    },
    {
      text: "`head` puts the heading at the start, in the middle or `beside` the features, and `look` changes the hairlines for cards, which hold together better on a busy page:",
      code: '<FeaturesGrid head="beside" />\n<FeaturesGrid head="center" look="cards" tone="muted" />',
    },
    {
      text: "Six fill two rows of three, and four stand two by two. A last row that isn't full stays at the start.",
    },
  ],
  accessibility:
    "A section named by its title. The features are a list, so a screen reader says how many there are, and each name is a heading one level below the title. The icons are hidden from it. Only the link can be clicked, and not the whole tile, so the words can still be selected.",
} as const satisfies Item;
