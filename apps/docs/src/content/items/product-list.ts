import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "product-list",
  title: "Product List",
  description: "A department of a shop: filters with the number behind each, an order, and more.",
  category: "shop-templates",
  family: "shop-lists",
  keywords: [
    "category page",
    "collection page",
    "product filters",
    "faceted search",
    "sort products",
    "load more",
    "catalogue",
  ],
  makeItYours: [
    {
      text: "The products of a department come from your shop as `products`, and `options` names those of their options that people can filter by. Departments, colours, sizes and prices are taken from the products themselves, each with the number of products behind it.",
      code: '<ProductList\n  title="Coats and shirts"\n  products={clothes}\n  options={["Size", "Colour"]}\n  path="/goods/"\n/>',
    },
    {
      text: "What people choose stands in the address: `?colour=moss&price=20-80&sort=price-up`. So Back takes off the last filter, and a link that is passed on shows the same. Hand the query to `search`, and your server sends the list filtered in the first HTML, and the next page to people without scripts.",
      code: "export default async function Page({ searchParams }) {\n  return <ProductList headingLevel={1} products={products} search={await searchParams} />;\n}",
    },
    {
      text: '`look="boards"` sets the products on shelves, each as large beside the others as it is in life. `filters="drawer"` keeps the filters behind a button at every width, so that the boards get the whole page.',
      code: '<ProductList look="boards" filters="drawer" products={products} />',
    },
    {
      text: "It looks through the products in the browser, which is quick for some hundreds of them. With thousands, ask your server in place of `find` and `countWith` in `product-list-filter.ts`, and give Product Grid `busy` until the answer is there.",
    },
  ],
  accessibility:
    "A region named by its title. The filters are fieldsets, and the new number of products is said once after each choice. On a narrow page they stand in a dialog that changes nothing until its button is pressed. A filter that leads to nothing stays where it is, dimmed. After a press on Show more with a key, the focus goes to the first new product.",
} as const satisfies Item;
