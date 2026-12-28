import type {
  BuyBoxActionOwnProps,
  BuyBoxOwnProps,
  BuyBoxPromisesOwnProps,
  BuyBoxQuantityOwnProps,
  BuyBoxRatingOwnProps,
  BuyBoxTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const box: PropDocs<BuyBoxOwnProps> = {
  product: {
    type: "BuyBoxProduct",
    description:
      "Required. Its name, options and variants, and its rating and reviews if it has some. Hand in the same object at each render, and a new one when something in it changes.",
  },
  value: {
    type: "Record<string, string | null | undefined>",
    description: "The chosen value of each option by the option's name, when you keep it.",
  },
  defaultValue: {
    type: "Record<string, string | null | undefined>",
    description:
      "What is chosen at the start. Default nothing: a size that nobody chose comes back as a parcel.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with all that is chosen. details.variant is what that is in the stock, and details.cancel leaves everything as it was.",
  },
  quantity: { type: "number", description: "How many of it, when you keep that." },
  defaultQuantity: { type: "number", default: "1", description: "How many at the start." },
  onQuantityChange: {
    type: "(quantity: number) => void",
    description: "Runs with a new quantity, also when it goes down because fewer are left.",
  },
  max: {
    type: "number",
    description: "The most of it in one order. What is in stock counts by itself.",
  },
  onAdd: {
    type: "(order: { variant, quantity }) => BuyBoxAnswer | Promise<BuyBoxAnswer>",
    description:
      'Puts it in the cart. Return the promise of your request: until it settles no button adds a second time. Resolve with { error: "…" } to say why it can\'t be.',
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Runs with what onAdd or onNotify threw. Without this handler it goes to the console.",
  },
  onNotify: {
    type: "(notice: { variant, email }) => BuyBoxAnswer | Promise<BuyBoxAnswer>",
    description:
      "Notes who wants to hear when something is back. Without it, what is sold out says so and offers nothing.",
  },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: MoneyProvider\'s.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the prices. Default: MoneyProvider's, else the visitor's.",
  },
  labels: {
    type: "Partial<BuyBoxLabels>",
    description:
      "The words: choose, failed, quantity, fewer, notify, email, emailHint and noted. Those of the button, the price and the stock are props of their parts.",
  },
};

const title: PropDocs<BuyBoxTitleOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "1",
    description: "Which heading it is. On the product's own page it is the first one.",
  },
};

const rating: PropDocs<BuyBoxRatingOwnProps> = {
  href: { type: "string", description: 'Where the reviews are, such as "#reviews".' },
};

const action: PropDocs<BuyBoxActionOwnProps> = {
  buttonOnly: {
    type: "boolean",
    default: "false",
    description:
      "Only the button, for a Sticky Buy Bar. The reason for an error and the notice for what is sold out stand at the other BuyBoxAction, where this one leads to.",
  },
  children: {
    type: "ReactNode",
    description: "What stands beside the button, such as a Wishlist Button.",
  },
};

const quantity: PropDocs<BuyBoxQuantityOwnProps> = {
  children: { type: "ReactNode", description: "What stands beside it, such as BuyBoxStock." },
};

const promises: PropDocs<BuyBoxPromisesOwnProps> = {
  items: {
    type: "readonly { icon?: ReactNode; text: string; href?: string }[]",
    description: "Required. What you promise. Two to four of them are read, more are not.",
  },
};

const piece = (id: string, label: string, text: string) => ({
  text,
  label,
  href: `/docs/components/${id}/`,
});

export default {
  kind: "component",
  id: "buy-box",
  title: "Buy Box",
  description: "Price, options, stock, quantity and the buy button of one product, in one state.",
  category: "commerce",
  keywords: [
    "product page",
    "product form",
    "add to cart",
    "quick view",
    "sold out",
    "back in stock",
  ],
  imports: [
    "BuyBox",
    "BuyBoxAction",
    "BuyBoxOptions",
    "BuyBoxPrice",
    "BuyBoxQuantity",
    "BuyBoxStock",
    "BuyBoxTitle",
  ],
  usage:
    '<BuyBox product={coat} currency="EUR" onAdd={({ variant, quantity }) => addToCart(variant.id, quantity)}>\n  <BuyBoxTitle />\n  <BuyBoxPrice />\n  <BuyBoxOptions />\n  <BuyBoxQuantity />\n  <BuyBoxStock />\n  <BuyBoxAction />\n</BuyBox>',
  usageImports: [{ from: "./api", names: ["addToCart", "coat"] }],
  clientUsage: true,
  examples: ["buy-box-basic", "buy-box-single", "buy-box-sold-out", "buy-box-two-places"],
  exampleTitles: {
    "buy-box-single": "One kind, without options",
    "buy-box-sold-out": "Sold out, with a notice by email",
    "buy-box-two-places": "Picture, page and bar in step",
  },
  notes: [
    {
      id: "one-state",
      title: "One state for all places",
      text: "Put `BuyBox` round everything that is about the product: the gallery, the column and the bar at the foot of the page. All parts read the same choice, so the bar can't add size M while the page shows L. `useBuyBox()` gives the choice to parts of your own, such as a gallery that follows the colour.",
    },
    {
      id: "nothing-chosen",
      title: "Nothing is chosen for people",
      text: "Until every option is chosen, the price is the lowest one that is still possible, and the button says what is missing. A press on it leads there. An option with a single value counts as chosen. A value that this product doesn't have, as an old link may say, counts as open.",
    },
    {
      id: "stock",
      title: "What a variant says about itself",
      text: "Each variant has an `id`, its `options` and a `price`, and as you have them `was`, `stock`, `available` and `ahead`. At a `stock` of 0 it is sold out. With `available: true` it can be bought all the same, in any quantity, and nothing is said of the stock. `ahead` is for what is sold before it is there, as `pre-order` or `back-order`.",
    },
    {
      id: "meanwhile",
      title: "Another choice while it is added",
      text: "People can go on choosing while a request is on its way. The answer is about the one that was sent: when that one can't be added, the reason comes with its name, and the button adds what shows now.",
    },
    {
      id: "fewer",
      title: "Fewer than were wanted",
      text: "When another variant has less in stock than the quantity, the quantity goes down, `onQuantityChange` hears of it, and a sentence says so. It doesn't go up again by itself.",
    },
    {
      id: "no-form",
      title: "Not inside a form",
      text: "The notice for what is sold out is a form of its own. A form inside a form isn't allowed in HTML, so don't put a `BuyBox` into one.",
    },
  ],
  props: [
    {
      component: "BuyBox",
      rows: { ...box, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
    {
      component: "BuyBoxTitle",
      rows: {
        ...title,
        children: { type: "ReactNode", description: "Default: the product's name." },
        render: renderRow,
      },
      inherits: {
        ...renderNote("div"),
        text: "Also takes any heading attribute. More on render in",
      },
    },
    {
      component: "BuyBoxRating",
      rows: rating,
      inherits: piece("rating", "Rating", "Also takes every prop of RatingDisplay. See"),
    },
    {
      component: "BuyBoxPrice",
      rows: {
        value: {
          type: "number | string | null",
          description:
            "The price. Default: that of the chosen variant, or the lowest one while something is open.",
        },
        was: {
          type: "number | string | null",
          description: "The price before. Default: that of the same variant.",
        },
      },
      inherits: piece("price", "Price", "Takes every prop of Price, and yours win. See"),
    },
    {
      component: "BuyBoxOptions",
      rows: {
        children: {
          type: "ReactNode",
          description:
            "VariantOptions, for another order or look, or with a size guide as action. Default: one for each option.",
        },
      },
      inherits: piece(
        "variant-picker",
        "Variant Picker",
        "Also takes every prop of Variant Picker but those of its value. See",
      ),
    },
    {
      component: "BuyBoxStock",
      rows: {
        className: {
          type: "string",
          description:
            "Styles the place that it keeps free until something is chosen, not the words in it.",
        },
      },
      inherits: piece(
        "stock-status",
        "Stock Status",
        "Takes every prop of Stock Status but status and count. See",
      ),
    },
    {
      component: "BuyBoxQuantity",
      rows: quantity,
      inherits: piece(
        "quantity-stepper",
        "Quantity Stepper",
        "Takes every prop of Quantity Stepper but those of its value. See",
      ),
    },
    {
      component: "BuyBoxAction",
      rows: action,
      inherits: piece(
        "add-to-cart-button",
        "Add to Cart Button",
        "Also takes the props of Add to Cart Button that are about its look and its words. See",
      ),
    },
    {
      component: "BuyBoxDelivery",
      rows: {
        arrives: {
          type: "string | number | Date | [from, to]",
          description: "The day it arrives, or the first and the last of several.",
        },
        orderBy: {
          type: "string | number | Date | null",
          description: "Until when to order for that day.",
        },
      },
      inherits: piece(
        "delivery-estimate",
        "Delivery Estimate",
        "Takes every prop of Delivery Estimate. It is gone for what is sold out. See",
      ),
    },
    {
      component: "BuyBoxPromises",
      rows: promises,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute." },
    },
    {
      component: "useBuyBox",
      rows: {
        product: { type: "BuyBoxProduct", description: "Given back: what the BuyBox was given." },
        value: {
          type: "Record<string, string>",
          description: "Given back: the chosen value of each option, by the option's name.",
        },
        variant: {
          type: "BuyBoxVariant | undefined",
          description:
            "Given back: what that is in the stock. undefined while an option is open. Name your own type with useBuyBox<MyVariant>().",
        },
        names: {
          type: "readonly string[]",
          description: 'Given back: what is chosen in words, such as ["Moss", "M"].',
        },
        quantity: { type: "number", description: "Given back: how many of it." },
        max: { type: "number | undefined", description: "Given back: the most there can be." },
        availability: {
          type: '"available" | "pre-order" | "back-order" | "sold-out" | "choose"',
          description: "Given back: whether it can be bought.",
        },
        status: {
          type: '"idle" | "pending" | "added" | "error"',
          description: "Given back: where the adding stands, whichever button began it.",
        },
        add: {
          type: "() => Promise<boolean>",
          description:
            "Given back: does what the button does, and resolves with whether it was added.",
        },
      },
    },
  ],
  variants: {
    axes: {
      state: ["to choose", "chosen", "adding", "added", "failed", "sold out", "notice"],
    },
  },
  size: {
    limit: 4700,
    why: "Ten parts and the rules between them: what is still open, what it costs until then, how many are left, one request for all buttons, and the notice for what is sold out.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to each option, the quantity and the button." },
    { keys: "Arrow keys", action: "Choose another value of the option that has the focus." },
    {
      keys: "Enter or Space on the button",
      action: "Adds it, or leads to the first option that is still open.",
    },
  ],
  accessibility:
    "The box is a region with the product's name. A choice is read out with its price, and a sentence says when the quantity had to go down. The button is never out of use for a missing size: a press takes the focus to that option, whose group then has the words of what to do. Of two buttons only the one that was pressed says how it went. The email field takes the focus when it comes, and so do the words after it. The parts are read in the order in which you write them, so keep title, price, options, quantity and button in this order whatever the columns do.",
  motion: "Nothing moves by itself. The button turns a small wheel while a request is on its way.",
} as const satisfies Item;
