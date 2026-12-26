import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "category-tiles",
  title: "Category Tiles",
  description: "The departments of a shop as pictures with names, in a grid without a hole.",
  category: "shop-templates",
  family: "shop-home",
  keywords: ["departments", "categories", "collections", "shop by category", "image grid", "tiles"],
  makeItYours: [
    {
      text: "Give your departments as `categories`, from one to twelve. How wide each tile is comes from their number, so no row ends with a hole. Without a `picture` the place of one stays, plain.",
      code: '<CategoryTiles\n  categories={[\n    { name: "Lamps", href: "/lamps", count: 24, picture: { src: "/lamps.webp", alt: "", width: 1200, height: 900 } },\n  ]}\n/>',
    },
    {
      text: '`look="row"` sets many small departments in a row of round pictures that scrolls. `look="list"` writes them in lines, for a page of all departments.',
      code: '<CategoryTiles look="row" title="Departments" more={null} />',
    },
  ],
  accessibility:
    "A region named by its title, with a list of links. A link says the department and how much is in it. The pictures are decoration, as the name stands below each of them and never on it.",
} as const satisfies Item;
