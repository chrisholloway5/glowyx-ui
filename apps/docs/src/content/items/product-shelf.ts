import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "product-shelf",
  title: "Product Shelf",
  description: "A handful of products and why they stand there: seen last, new, goes well with.",
  category: "shop-templates",
  family: "shop-home",
  keywords: [
    "related products",
    "recommendations",
    "recently viewed",
    "new arrivals",
    "cross-selling",
    "product carousel",
  ],
  makeItYours: [
    {
      text: "The products come from your shop as `products`. Shop Data names their type, `ShopProduct`, and shows how to turn an answer of your shop system into it. Without any the section draws nothing, no title either.",
      code: '<ProductShelf title="Seen last" description={null} products={seen} path="/goods/" />',
    },
    {
      text: '`look="board"` sets them on a board, each as large beside the others as it is in life. It wants pictures that are cut out, and a `size` in centimetres for each.',
      code: '<ProductShelf look="board" products={forTheTable} />',
    },
    {
      text: "From a page on the server, pass `labels` that are texts, and change those that are functions, such as `from`, in the data file.",
    },
    {
      text: "Say in `description` why these stand there. Where somebody pays for a place, that has to be said too.",
    },
  ],
  accessibility:
    "A region named by its title, with a list in it. The row's arrows are for people with a mouse, and all it holds can be reached with Tab, which brings a card that was cut into sight. The board has no arrows and nothing out of sight.",
} as const satisfies Item;
