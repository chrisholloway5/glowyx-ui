import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cart-page",
  title: "Cart Page",
  description: "The goods with their quantities, what they come to, and the way to pay.",
  category: "shop-templates",
  family: "cart",
  keywords: ["shopping cart", "basket", "bag", "order summary", "discount code", "save for later"],
  makeItYours: [
    {
      text: "The page begins with a cart that keeps itself, so that you can try it. Hand in your own as `cart`: the items and what changes them. Each function may return a promise. When it is rejected, the line goes back to what it was and says so.",
      code: '"use client";\n\nexport function YourCart() {\n  const cart = useYourCart();\n  return (\n    <CartPage\n      cart={{\n        items: cart.items,\n        saved: cart.saved,\n        onQuantityChange: cart.setQuantity,\n        onRemove: cart.remove,\n        onRestore: cart.add,\n      }}\n    />\n  );\n}',
    },
    {
      text: "The sums are exact, but they are worked out in the browser: they show people what to expect. Hand in `amounts` from your server where you have them, and always charge what your server has worked out. A tax that comes on top goes into `extras`, with its name.",
      code: 'cart={{\n  items,\n  amounts: {\n    goods: "54.00",\n    savings: [{ code: "WINTER", saving: "5.40" }],\n    delivery: "5.90",\n    wrap: null,\n    total: "54.50",\n    tax: "9.08",\n  },\n}}',
    },
    {
      text: "Codes for a discount go into `codes`, each with its `saving`, or with an `error` that says why it doesn't count. Together they never take off more than the goods cost. Keep what `onGiftChange` tells you and hand it in as `gift`, so that a reload finds it again.",
    },
    {
      text: "Say in `priceThen` what one cost when it was put in. When that is another price now, the line says by how much. What is `unavailable` stays in its place, says why, and isn't counted.",
    },
    {
      text: "`delivery` is the cheapest way to where most of your orders go, or `null` while you can't know. The total is then called one without delivery.",
      code: "<CartPage delivery={null} />",
    },
    {
      text: '`look="single"` sets the sums below the goods in one narrow column.',
      code: '<CartPage look="single" />',
    },
  ],
  accessibility:
    "A region named by its title. Each control says which of the goods it belongs to. A new quantity is read out once with the new total, and not after each press. Undo takes the place of what is taken out, and gets the focus. On a narrow page the total and the way to pay stay at the lower edge while the goods go by, and leave where they stand in the page.",
} as const satisfies Item;
