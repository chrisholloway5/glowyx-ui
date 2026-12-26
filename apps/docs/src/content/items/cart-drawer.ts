import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cart-drawer",
  title: "Cart Drawer",
  description: "The cart beside the page: what was just put in, the sum and the way to pay.",
  category: "shop-templates",
  family: "cart",
  keywords: [
    "mini cart",
    "side cart",
    "slide-out cart",
    "basket",
    "added to cart",
    "free delivery",
  ],
  makeItYours: [
    {
      text: "The goods on the page are there to try it. In your shop, set `CartDrawerPanel` into the header, around the button that opens it, and hand in the cart that all pages share.",
      code: '"use client";\n\nexport function HeaderCart() {\n  const cart = useYourCart();\n  const [open, setOpen] = useState(false);\n  return (\n    <CartDrawerPanel cart={cart} open={open} onOpenChange={setOpen}>\n      <DrawerTrigger render={<CartButton count={cart.count} />} />\n    </CartDrawerPanel>\n  );\n}',
    },
    {
      text: 'It opens by itself for the first thing that is put in, and after that the number on the button says enough. `openOnAdd="always"` opens it each time, and `"never"` leaves it to the button.',
      code: '<CartDrawer openOnAdd="never" />',
    },
    {
      text: "The browser's Back closes the drawer and stays on the page. A link in it leaves no step behind to which Back would lead in vain.",
    },
    {
      text: "`freeFrom` is the sum from which on sending costs nothing. `null` leaves the line about it out, and so does an empty cart. When all that is in it is sold out, it says so and has no way to pay.",
      code: "<CartDrawer freeFrom={null} whole={null} />",
    },
    {
      text: '`look="floating"` keeps the drawer a little away from the edges of the window.',
      code: '<CartDrawer look="floating" />',
    },
  ],
  accessibility:
    "The drawer is a dialog named by its title and how much is in the cart. The focus goes to that title, and when it closes, back to the button that opened it. Escape, the browser's Back and a press beside it close it. What was put in is said once. The sum and the way to pay stay in view while the lines scroll.",
} as const satisfies Item;
