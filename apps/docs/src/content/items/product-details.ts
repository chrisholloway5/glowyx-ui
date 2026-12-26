import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "product-details",
  title: "Product Details",
  description: "The story, facts, care and papers of a product, open enough to be found.",
  category: "shop-templates",
  family: "product-pages",
  keywords: ["specifications", "product description", "materials", "care", "size", "downloads"],
  makeItYours: [
    {
      text: "Give the facts in `groups`. A measure can stand in both systems: a switch then appears above, and turns all of them at once. A fact with `when` is only for one kind, and takes the place of the one with the same label once that kind is in `chosen`.",
      code: '<ProductDetails\n  chosen={{ Size: "L" }}\n  groups={[\n    {\n      title: "Measures",\n      facts: [\n        { label: "Length", value: { metric: "104 cm", imperial: "41 in" } },\n        { label: "Length", value: { metric: "107 cm", imperial: "42 in" }, when: { Size: "L" } },\n      ],\n    },\n  ]}\n/>',
    },
    {
      text: '`look="sheet"` sets each part in a line of its own across the page, for things with many facts. `look="folded"` folds the parts, and one that is closed says in its line what is in it, for a narrow place beside pictures.',
      code: '<ProductDetails look="folded" />',
    },
    {
      text: "Leave out what you don't know: an empty group leaves no heading. A list that is empty, such as `downloads={[]}`, is left out too.",
    },
  ],
  accessibility:
    "A region named by its title. Each part has a heading, and the facts are description lists. On a phone a part folds after its first lines, with a button that names it. The browser's search finds what is folded, and it opens then. Tab stops at nothing that is out of sight.",
} as const satisfies Item;
