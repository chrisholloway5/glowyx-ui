import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "product-page",
  title: "Product Page",
  description: "One product with its pictures, choices, delivery day and the way into the cart.",
  category: "shop-templates",
  family: "product-pages",
  keywords: [
    "product detail",
    "pdp",
    "buy box",
    "gallery",
    "add to cart",
    "size guide",
    "variants",
  ],
  makeItYours: [
    {
      text: "Hand in your `product`, and what adds it. `onAdd` gets the variant and the quantity, and may be a function on your server. Give back `{ error }` with a reason, and it stands below the button. Leave `onAdd` out, and the button only shows what it would do. Leave `onNotify` out, and the page says that nothing noted the email.",
      code: "<ProductPage\n  product={product}\n  onAdd={addToCart}\n  onNotify={noteAddress}\n/>",
    },
    {
      text: "The colour stands in the address, so that a link leads to one of them. Hand in `search` from your server, and its page begins with that colour. A link to a colour that is gone says so. `address` names the options that stand there.",
      code: "export default async function Page({ params, searchParams }) {\n  const product = await findProduct((await params).slug);\n  return <ProductPage product={product} search={await searchParams} />;\n}",
    },
    {
      text: "Put what belongs below into it: Product Details, Product Shelf, Product Reviews. A part of your own there reads with `useBuyBox` what is chosen.",
      code: '<ProductPage headingLevel={1}>\n  <ProductDetails headingLevel={2} />\n  <ProductReviews headingLevel={2} id="reviews" />\n</ProductPage>',
    },
    {
      text: "Work out the day of `delivery` on your server, and hand in its time as `now`, for visitors whose clock is wrong. `null` leaves the line out.",
      code: '<ProductPage\n  now={Date.now()}\n  delivery={{ arrives: "2026-01-15", orderBy: "2026-01-13T14:00:00+01:00", price: 0 }}\n/>',
    },
    {
      text: "What isn't sold any more keeps its page and leads to what came after it.",
      code: '<ProductPage successor={{ name: "Field jacket", href: "/goods/field-jacket" }} />',
    },
  ],
  accessibility:
    "A region named by its title, which is the product's name and stands before the pictures at every width. Sizes and colours are groups of buttons that say what is sold out. A change is read out with the new price and the stock. The button is never out of use for a missing size: a press leads there. The bar at the foot of a phone is a region of its own, and adds what the page adds.",
} as const satisfies Item;
