import type { CartFillIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const cartFillIconProps: PropDocs<CartFillIconOwnProps> = {
  count: {
    type: "number",
    description:
      "How many things are in the cart. Leave it undefined until you know: the cart is drawn empty then.",
  },
  full: {
    type: "number",
    default: "6",
    description: "From how many things on the cart is drawn full, with three boxes.",
  },
  refusedKey: {
    type: "unknown",
    description:
      "Shakes the cart each time this value changes, such as a count of what was refused. Not when the page opens.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "cart-fill-icon",
  title: "Cart Fill Icon",
  description: "A cart that fills as things are put in and shakes when one is refused.",
  category: "icons",
  keywords: ["cart", "trolley", "basket", "shop", "add to cart", "checkout"],
  imports: ["CartFillIcon"],
  usage:
    'export function CartLine({ count }: { count: number }) {\n  return (\n    <p className="flex items-center gap-2">\n      <CartFillIcon count={count} />\n      {count} in your cart\n    </p>\n  );\n}',
  examples: [
    "cart-fill-icon-basic",
    "cart-fill-icon-quantity",
    "cart-fill-icon-button",
    "cart-fill-icon-refused",
  ],
  exampleTitles: {
    "cart-fill-icon-button": "In a Cart Button",
    "cart-fill-icon-quantity": "Beside its text",
    "cart-fill-icon-refused": "When one is refused",
  },
  notes: [
    {
      id: "boxes",
      title: "How full it is drawn",
      text: "One box stands for the first few things, two for more than half of what fills the cart, and three for `full` and above. Where two or three things are a lot, set `full={3}`: then each has a box of its own. For your own styles, `data-level` on the svg is empty, some or full.",
    },
    {
      id: "changes",
      title: "What moves",
      text: "Each thing more lets a box fall in, also where as many are drawn as before, and each thing less lifts one out. From `full` on the heap only bounces.",
    },
    {
      id: "refusals",
      title: "When one is refused",
      text: "Change `refusedKey` each time something can't go into the cart, such as a fifth ticket where four are allowed. The cart shakes once. That says only that it didn't work, so say why in words, in an element with role=\"status\".",
    },
    {
      id: "unknown",
      title: "Before the cart is known",
      text: "A server rarely knows what a visitor has in the cart. Pass `undefined` until you do, not 0: the boxes are then simply there once the count is, and don't fall in on each page.",
    },
    {
      id: "number",
      title: "How many there are",
      text: "The icon says how full the cart is, not how many things are in it. Write the number beside it, or give the icon to a Cart Button. A badge with the number covers a corner of the cart, and a dot leaves more of it to be seen.",
      code: '<CartButton\n  count={count}\n  indicator="dot"\n  icon={<CartFillIcon count={count} />}\n/>',
    },
  ],
  props: [{ component: "CartFillIcon", rows: cartFillIconProps, inherits: svgNote }],
  variants: {
    axes: {
      level: ["empty", "some", "full"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    'Hidden from screen readers, so put the count in words beside it. Where it stands alone, say it in label: "Cart, 3 things". Nothing is announced when the count changes: say that where something is added.',
  motion:
    "A box falls in within 300 ms and is lifted out within 200 ms. The bounce of a full cart and the shake of a refusal take 400 ms. Nothing plays when the page opens. With reduced motion every change is there at once, and nothing bounces or shakes.",
} as const satisfies Item;
