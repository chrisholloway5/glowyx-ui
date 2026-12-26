import type {
  CartLineImageOwnProps,
  CartLineNoteOwnProps,
  CartLineOptionOwnProps,
  CartLineOwnProps,
  CartLinePriceOwnProps,
  CartLineRemoveOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<CartLineOwnProps> = {
  name: {
    type: "string",
    description: 'What it is, such as "Linen shirt". Every control in the line is named after it.',
  },
  quantity: {
    type: "number",
    description: "How many of it there are. The parts take it from here.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "A picture of 88px, or 72px on a phone, or a compact one of 56px.",
  },
  status: {
    type: '"default" | "pending" | "removed" | "unavailable"',
    default: '"default"',
    description:
      "pending while a change is being saved: only the price steps back. removed leaves one line with Undo. unavailable is what can't be bought any more.",
  },
  onRestore: {
    type: "() => void",
    description: "Called for a press on Undo. Without it a removed line has no such button.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Nothing can be changed, as in an order that is placed.",
  },
  labels: {
    type: "Partial<CartLineLabels>",
    description:
      "The words: remove, removeName, removed, undo, undoName, restored, quantity, each and notCounted.",
  },
};

const image: PropDocs<CartLineImageOwnProps> = {
  alt: {
    type: "string",
    default: '""',
    description: "Empty, as the name stands beside it.",
  },
  count: {
    type: "number",
    description: "A number at its corner, where no other part says how many there are.",
  },
  children: {
    type: "ReactNode",
    description: "A picture of your own, such as an `<svg>`, in place of an address.",
  },
};

const option: PropDocs<CartLineOptionOwnProps> = {
  label: {
    type: "ReactNode",
    description: 'What was chosen from, such as "Size".',
  },
  value: { type: "ReactNode", description: 'The choice, such as "M".' },
};

const note: PropDocs<CartLineNoteOwnProps> = {
  tone: {
    type: '"info" | "warning" | "error"',
    default: '"info"',
    description: "What kind of news it is.",
  },
};

const price: PropDocs<CartLinePriceOwnProps> = {
  value: {
    type: "MoneyAmount | null",
    description: "What the whole line costs. It is never worked out here. 0 says Free.",
  },
  each: {
    type: "MoneyAmount | null",
    description: "What one costs. Shown below the price when there is more than one.",
  },
};

const remove: PropDocs<CartLineRemoveOwnProps> = {
  onRemove: {
    type: "() => void",
    description: "Called for a press. Set the line's status to removed in it.",
  },
};

export default {
  kind: "component",
  id: "cart-line",
  title: "Cart Line",
  description: "One thing in a cart or an order: picture, choices, quantity, price and remove.",
  category: "commerce",
  keywords: ["cart item", "basket item", "line item", "shopping cart", "order item"],
  imports: [
    "CartLine",
    "CartLineImage",
    "CartLineOption",
    "CartLineOptions",
    "CartLinePrice",
    "CartLineQuantity",
    "CartLineRemove",
    "CartLineTitle",
  ],
  usage:
    '<ul>\n  <CartLine name="Linen shirt" quantity={2}>\n    <CartLineImage src="/shirt.jpg" />\n    <CartLineTitle render={<a href="/linen-shirt" />} />\n    <CartLineOptions>\n      <CartLineOption label="Size" value="M" />\n    </CartLineOptions>\n    <CartLineQuantity />\n    <CartLinePrice value="98.00" each="49.00" currency="EUR" />\n    <CartLineRemove />\n  </CartLine>\n</ul>',
  examples: [
    "cart-line-basic",
    "cart-line-notes",
    "cart-line-compact",
    "cart-line-bundle",
    "cart-line-read-only",
  ],
  exampleTitles: {
    "cart-line-notes": "News about a line",
    "cart-line-bundle": "A set and its parts",
    "cart-line-read-only": "In a finished order",
  },
  notes: [
    {
      id: "remove",
      title: "Taking it out",
      text: 'Set `status="removed"` instead of dropping the item from your list: one quiet line with Undo stays in its place, so nothing jumps under the finger and a slip costs one press. No timer runs. Leave removed items out of the totals at once, and out of the list when the cart is opened again.',
      code: '<CartLine\n  name={item.name}\n  status={item.removed ? "removed" : "default"}\n  onRestore={() => update(item.id, { removed: false })}\n>\n  <CartLineTitle />\n  <CartLineRemove onRemove={() => update(item.id, { removed: true })} />\n</CartLine>',
    },
    {
      id: "total",
      title: "The total is yours",
      text: "`CartLinePrice` shows the `value` it is given and never multiplies, since a discount by quantity would make that wrong. Pass `each` too, and people can check it. `multiplyMoney` does it without rounding errors where one times the other is right.",
    },
    {
      id: "order",
      title: "The order of the parts",
      text: "Write them as they are read: picture, title, options, notes, quantity, price, actions. Any other child has a row of its own at the full width, as a nested list of what is in a set has.",
    },
    {
      id: "surface",
      title: "On a coloured surface",
      text: "The number on the picture has a ring in the colour of the page. On another surface, name that colour in `--glowyx-cart-line-surface`.",
    },
  ],
  props: [
    {
      component: "CartLine",
      rows: { ...props, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Renders an li, and also takes any attribute of it. Outside a list pass render={<div />}. More in",
      },
    },
    {
      component: "CartLineImage",
      rows: image,
      inherits: {
        text: "Also takes every prop of Image but ratio. See",
        label: "Image",
        href: "/docs/components/image/",
      },
    },
    {
      component: "CartLineTitle, CartLineOptions, CartLineActions",
      rows: { render: renderRow },
      inherits: partsNote,
    },
    { component: "CartLineOption", rows: option, inherits: renderNote("div") },
    {
      component: "CartLineNote",
      rows: note,
      inherits: {
        text: "Also takes every prop of",
        label: "Inline Message",
        href: "/docs/components/inline-message/",
      },
    },
    {
      component: "CartLineQuantity",
      rows: {
        value: {
          type: "number",
          description: "The quantity, when it isn't on the CartLine.",
        },
        onValueChange: {
          type: "(quantity: number) => void",
          description: "Called with the new quantity.",
        },
      },
      inherits: {
        text: "Also takes every prop of Quantity Stepper but itemName, which is the line's. See",
        label: "Quantity Stepper",
        href: "/docs/components/quantity-stepper/",
      },
    },
    {
      component: "CartLinePrice",
      rows: price,
      inherits: {
        text: "Also takes was, currency and the other props of Price but to, from and period. See",
        label: "Price",
        href: "/docs/components/price/",
      },
    },
    {
      component: "CartLineRemove",
      rows: remove,
      inherits: {
        text: "Also takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      density: ["comfortable", "compact"],
      state: ["default", "on sale", "pending", "removed", "unavailable", "read-only"],
    },
  },
  size: {
    limit: 3800,
    why: "Ten parts with one layout for all of them, and the line that takes the place of a removed one.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the link, the quantity and the actions of each line." },
    { keys: "Enter or Space on Remove", action: "Takes it out. The focus moves to Undo." },
    {
      keys: "Enter or Space on Undo",
      action: "Brings it back. The focus moves to its Remove button.",
    },
  ],
  accessibility:
    'A list item. Every control holds the name of the goods: "Remove Linen shirt", "Quantity, Linen shirt". The options are a description list, and notes describe the quantity, so they are read with it. Taking out and bringing back are each said once. An unavailable line keeps its Remove button and says that it isn\'t counted, in words and not by its grey alone.',
  motion:
    "A line folds to its Undo, and back, in 200 ms, so the lines below slide. With reduced motion it changes at once. While a change is being saved the price fades to grey, and nothing spins.",
  variables: [
    {
      name: "--glowyx-cart-line-pad",
      default: "1rem",
      description: "The space over and under each line.",
    },
    {
      name: "--glowyx-cart-line-picture-size",
      default: "72px",
      description: "How wide the picture is.",
      part: "cart-line-image",
    },
  ],
} as const satisfies Item;
