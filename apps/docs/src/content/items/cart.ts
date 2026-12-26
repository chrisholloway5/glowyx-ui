import type {
  CartFooterOwnProps,
  CartGroupOwnProps,
  CartListOwnProps,
  CartOwnProps,
  CartSavedOwnProps,
  CartStatusOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cart: PropDocs<CartOwnProps> = {
  items: {
    type: "readonly CartItem[] | null | undefined",
    required: true,
    description:
      "What is in it, as your shop knows it. Leave it undefined until you know, and the cart loads: [] is an empty one.",
  },
  onQuantityChange: {
    type: "(id: string, quantity: number) => void | Promise<void | { value: number }>",
    description: "Saves a new quantity. Without it the quantities are only shown.",
  },
  onRemove: {
    type: "(id: string) => void | Promise<void>",
    description: "Takes a line out. Without it no line has a Remove button.",
  },
  onRestore: {
    type: "(item: CartItem) => void | Promise<void>",
    description:
      "Puts back what was taken out here: the whole item, with the quantity and the id it had. Without it there is no Undo.",
  },
  status: {
    type: '"ready" | "loading" | "updating" | "error"',
    default: '"ready"',
    description:
      "loading for the first load, updating while your shop works out new amounts, error when the cart couldn't be loaded. Lines that are there stay.",
  },
  onRetry: {
    type: "() => void",
    description: "Adds a button to a cart that couldn't be loaded.",
  },
  total: {
    type: "MoneyAmount | null",
    description:
      "What your shop asks for all of it, where that isn't the sum of the lines, as with a discount.",
  },
  layout: {
    type: '"page" | "panel"',
    default: '"page"',
    description:
      "page has the total beside the lines where there is room. panel is for a drawer or a popover: the lines scroll between head and foot.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Pictures of 88 or 56px, and the room around them.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5",
    default: "2",
    description: "Which heading the title is. Those of groups are one below.",
  },
  saveDelay: {
    type: "number",
    default: "0",
    description:
      "Waits so many milliseconds for further presses, and saves only the last quantity: ten quick presses are one request.",
  },
  added: {
    type: "string",
    description:
      "The id of what has just been put in. It is marked for a moment as the cart opens.",
  },
  itemActions: {
    type: "(item: CartItem) => ReactNode",
    description:
      'More buttons beside Remove, such as "Save for later". Keep the function outside of your component when the list is long.',
  },
  actions: {
    type: "ReactNode",
    description: "What stands below the total: the way to pay. For a cart without children.",
  },
  empty: {
    type: "ReactNode",
    description: "What people can do in an empty cart. For a cart without children.",
  },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the prices. Default: the MoneyProvider's, else the visitor's.",
  },
  labels: {
    type: "Partial<CartLabels>",
    description:
      "The words: title, total, empty, emptyHint, loading, failed, retry, notSaved, saved and moveToCart are texts; count, region, notRestored, moveToCartName, saidChange, saidFailure and saidElsewhere take what is written into them; line and quantity are the words of Cart Line and Quantity Stepper.",
  },
};

const list: PropDocs<CartListOwnProps> = {
  filter: {
    type: "(item: CartItem) => boolean",
    description: "Which of the items it lists. Default: those of its CartGroup, else all.",
  },
  children: {
    type: "(item: CartItem, line: CartListLine) => ReactNode",
    description:
      "Draws a line in your own way, or returns undefined for the usual one. Keep the function outside of your component when the list is long.",
  },
};

const group: PropDocs<CartGroupOwnProps> = {
  label: {
    type: "ReactNode",
    required: true,
    description: "Its heading: a seller, or a delivery.",
  },
  description: { type: "ReactNode", description: 'A line below it, such as "Arrives Friday".' },
  filter: {
    type: "(item: CartItem) => boolean",
    required: true,
    description: "Which of the items belong to it. A group without any isn't drawn.",
  },
  children: { type: "ReactNode", description: "Default: a CartList with its items." },
};

const saved: PropDocs<CartSavedOwnProps> = {
  items: {
    type: "readonly CartItem[]",
    required: true,
    description: "What is kept for later. It isn't counted, and isn't in the total.",
  },
  onMoveToCart: {
    type: "(id: string) => void | Promise<void>",
    description: "Puts it into the cart again. While a promise runs, its button shows that.",
  },
  onRemove: {
    type: "(id: string) => void | Promise<void>",
    description: "Takes it out. It leaves a line with Undo.",
  },
  onRestore: {
    type: "(item: CartItem) => void | Promise<void>",
    description: "Puts back what was taken out here.",
  },
};

const footer: PropDocs<CartFooterOwnProps> = {
  note: {
    type: "ReactNode",
    description: 'A sentence below the total, such as "Delivery is added at the checkout.".',
  },
  children: {
    type: "ReactNode | ((amounts: CartAmounts) => ReactNode)",
    description:
      "The way to pay. A function draws all of the foot by itself, from count, goods, total and busy.",
  },
};

const status: PropDocs<CartStatusOwnProps> = {
  tone: {
    type: '"info" | "success" | "warning" | "error"',
    default: '"info"',
    description: "What kind of news it is.",
  },
  children: {
    type: "ReactNode",
    description: 'About the whole cart, such as "One price has changed since your last visit.".',
  },
};

export default {
  kind: "component",
  id: "cart",
  title: "Cart",
  description: "The shopping cart: its lines, what was removed, its total and the way to pay.",
  category: "commerce",
  keywords: ["shopping cart", "basket", "shopping bag", "mini cart", "cart drawer", "checkout"],
  imports: ["Button", "Cart"],
  usageImports: [{ from: "glowyx-ui", names: ["type CartItem"] }],
  clientUsage: true,
  usage:
    'export function MyCart({ items, save, remove, putBack }: {\n  items: CartItem[];\n  save: (id: string, quantity: number) => Promise<void>;\n  remove: (id: string) => Promise<void>;\n  putBack: (item: CartItem) => Promise<void>;\n}) {\n  return (\n    <Cart\n      currency="EUR"\n      items={items}\n      onQuantityChange={save}\n      onRemove={remove}\n      onRestore={putBack}\n      actions={<Button nativeButton={false} render={<a href="/checkout" />}>Check out</Button>}\n    />\n  );\n}',
  examples: [
    "cart-basic",
    "cart-in-a-drawer",
    "cart-in-a-popover",
    "cart-by-seller",
    "cart-saved-for-later",
  ],
  exampleTitles: {
    "cart-in-a-drawer": "In a drawer",
    "cart-in-a-popover": "Under a header",
    "cart-by-seller": "By seller",
    "cart-saved-for-later": "Saved for later",
  },
  notes: [
    {
      id: "items",
      title: "What is in it",
      text: "An item has an `id`, a `name`, a `quantity` and the `price` of one. All else is up to you. `image` is an address, or a picture of your own such as an `<svg>`. Pass `total` where a line doesn't cost its price times its quantity, as with three for two. What has a `unit` is weighed and counts as one thing. What is `unavailable` stays in the list, and is neither counted nor added up.",
      code: 'const items: CartItem[] = [\n  {\n    id: "shirt-moss-m",\n    name: "Linen shirt",\n    quantity: 2,\n    price: "49.00",\n    was: "65.00",\n    image: "/linen-shirt.jpg",\n    href: "/linen-shirt",\n    options: { Colour: "Moss", Size: "M" },\n    max: 6,\n    note: "Only 6 left",\n    noteTone: "warning",\n  },\n];',
    },
    {
      id: "saving",
      title: "Your shop decides",
      text: "The cart holds no goods: `items` is the truth and stays yours. A change shows at once and goes to your handler. Return its promise: if that is rejected, this one line goes back and says so, and the others are left alone. Resolve with `{ value: 2 }` when your shop has taken another quantity than the one asked for. A change from another tab comes in through `items` and is marked for a moment.",
      code: "<Cart\n  items={items}\n  onQuantityChange={async (id, quantity) => {\n    const line = await shop.setQuantity(id, quantity);\n    await reload();\n    return { value: line.quantity };\n  }}\n/>",
    },
    {
      id: "undo",
      title: "Taking out, and Undo",
      text: "What is taken out leaves the total at once. A line with Undo stays in its place until the cart closes, so that nothing jumps under the finger, and the empty cart shows only when no such line is left. Typing 0 takes a line out too, and so does one less than 1. An item with a `min` keeps to it. What comes back has to have its old `id`: if your shop gives each line a new one, use that of the goods instead, or both lines stand there.",
    },
    {
      id: "total",
      title: "The total",
      text: "The lines are added up to the cent. With a discount or a delivery in it, pass your shop's own `total`: while a change is being saved, the difference is added to it, until `items` and `total` come back from your shop. Change both of them together.",
    },
    {
      id: "window",
      title: "In a drawer or a popover",
      text: 'With `layout="panel"` the way to pay stays in sight, and the lines scroll above it. The window has to leave the scrolling to the cart: `scroll="body"` for a DrawerContent, `padding="none"` for a PopoverContent. Write CartHeader and CartFooter as direct children of the Cart then. A CartTitle rendered as the title of the window names it, and as its `initialFocus` it keeps the focus off the first button.',
      code: 'const title = useRef<HTMLHeadingElement>(null);\n\n<DrawerContent scroll="body" initialFocus={title}>\n  <Cart layout="panel" items={items}>\n    <CartHeader>\n      <CartTitle ref={title} tabIndex={-1} render={<DrawerTitle />} />\n    </CartHeader>\n    <CartList />\n    <CartFooter>\n      <Button>Check out</Button>\n    </CartFooter>\n  </Cart>\n</DrawerContent>',
    },
    {
      id: "lines",
      title: "Lines of your own",
      text: "A function in CartList draws a line from the parts of Cart Line. Its second argument has the props for each part, so Undo, failed changes and the total go on working. It has `quantity`, `pending`, `failed`, `message`, `setQuantity`, `remove` and `restore` too, for parts of your own.",
      code: '<CartList>\n  {(item, line) => (\n    <CartLine {...line.lineProps}>\n      <CartLineTitle />\n      {line.message && <CartLineNote tone="error">{line.message}</CartLineNote>}\n      <CartLineQuantity {...line.quantityProps} />\n      <CartLinePrice {...line.priceProps} />\n      <CartLineRemove {...line.removeProps} />\n    </CartLine>\n  )}\n</CartList>',
    },
  ],
  props: [
    {
      component: "Cart",
      rows: cart,
      inherits: {
        text: "Also takes any section attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "CartList", rows: list },
    { component: "CartGroup", rows: group },
    { component: "CartSaved", rows: saved },
    { component: "CartFooter", rows: footer },
    {
      component: "CartStatus",
      rows: status,
      inherits: {
        ...renderNote("div"),
        text: "All parts also take render, className and any attribute of their element. CartHeader and CartTitle have no other props, and CartEmpty has those of Empty State. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      layout: ["page", "panel"],
      state: ["filled", "loading", "updating", "with a removed line", "failed", "empty"],
    },
  },
  size: {
    limit: 8000,
    why: "It keeps each line ahead of the shop, puts it back when that fails, holds the place of what was taken out, hands the focus on, and says it all in one sentence.",
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the link, the quantity and the actions of each line, and on to the way to pay.",
    },
    {
      keys: "Arrow up, Arrow down",
      action: "In a number: one more or less. One less than 1 takes the line out.",
    },
    { keys: "Enter", action: "In a number: takes what is typed. 0 takes the line out." },
    { keys: "Enter or Space on Remove", action: "Takes the line out. The focus moves to Undo." },
  ],
  accessibility:
    "A region named “Cart, 7 items” with a list. Every control holds the name of its goods, and what was chosen too where a name comes twice. Once somebody pauses, a screen reader hears all that was changed in one sentence, with the new total: “Linen shirt, 3. Total €147.00”. When a line with the focus goes, the next one gets it.",
  motion:
    "What comes from elsewhere has a tint that fades within 1.6 seconds. With reduced motion it doesn't fade, and is gone after the same time.",
} as const satisfies Item;
