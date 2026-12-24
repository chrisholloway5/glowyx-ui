import type { AddToCartButtonOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AddToCartButtonOwnProps> = {
  onAdd: {
    type: "() => unknown",
    description:
      "Puts it in the cart. Return the promise of your request: until it settles, another press does nothing. A rejected one offers to try again.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onAdd threw. Without this handler it goes to the console.",
  },
  status: {
    type: '"idle" | "pending" | "added" | "error"',
    description: "Where the adding stands, when you keep it yourself.",
  },
  confirmFor: {
    type: "number",
    default: "2000",
    description: "How long it says Added, in milliseconds. Infinity keeps it.",
  },
  availability: {
    type: '"available" | "pre-order" | "back-order" | "sold-out" | "choose"',
    default: '"available"',
    description: "Whether it can be bought. choose means that a size or a colour is missing.",
  },
  onUnavailablePress: {
    type: "() => void",
    description:
      "Called for a press on choose and sold-out. Without it the button is out of use then, and says why.",
  },
  quantity: {
    type: "number",
    default: "0",
    description:
      "How many of it are in the cart. Above 0 a Quantity Stepper takes the button's place.",
  },
  onQuantityChange: {
    type: "(quantity: number) => void",
    description:
      "Called with a new quantity, 0 for none. Without onAdd, a press on the button calls it with 1.",
  },
  max: {
    type: "number",
    description: "The most the stepper goes to, such as what is in stock.",
  },
  price: {
    type: "ReactNode",
    description:
      "What stands behind the words, such as a Price. It takes the button's colour, and is left out when sold out.",
  },
  itemName: {
    type: "string",
    description:
      "What is added. It ends the button's name, and is in what a screen reader hears afterwards.",
  },
  shape: {
    type: '"label" | "icon"',
    default: '"label"',
    description: "icon is a round button, whose words show in a tooltip.",
  },
  variant: {
    type: '"default" | "secondary" | "outline"',
    default: '"default"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high, and more when the words need two lines.",
  },
  fullWidth: { type: "boolean", default: "false", description: "As wide as what it stands in." },
  labels: {
    type: "Partial<AddToCartButtonLabels>",
    description:
      "The words. add, preOrder, backOrder, choose, soldOut, notify, added and error stand on the button. item, addedMessage and errorMessage take the itemName and are read by screen readers.",
  },
  stepperLabels: {
    type: "Partial<QuantityStepperLabels>",
    description:
      "The words of the Quantity Stepper: quantity, increase, decrease, remove and more.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the number in the stepper. Without it, the visitor's.",
  },
  className: {
    type: "string",
    description: "Goes to the element around the button, as style does.",
  },
};

export default {
  kind: "component",
  id: "add-to-cart-button",
  title: "Add to Cart Button",
  description: "Puts something in the cart and shows that it is on its way, in, or sold out.",
  category: "commerce",
  keywords: ["add to bag", "buy button", "sold out", "pre-order", "quick add", "notify me"],
  imports: ["AddToCartButton"],
  usage:
    'export function AddShirt({ add }: { add: () => Promise<void> }) {\n  return <AddToCartButton itemName="Linen shirt" onAdd={add} />;\n}',
  clientUsage: true,
  examples: [
    "add-to-cart-button-basic",
    "add-to-cart-button-with-price",
    "add-to-cart-button-becomes-a-stepper",
    "add-to-cart-button-missing-size",
    "add-to-cart-button-notify-me",
    "add-to-cart-button-in-a-list",
  ],
  exampleTitles: {
    "add-to-cart-button-missing-size": "When a size is missing",
    "add-to-cart-button-notify-me": "Notify me when it is back",
    "add-to-cart-button-in-a-list": "A round button on each card",
  },
  notes: [
    {
      id: "twice",
      title: "Pressed twice",
      text: "While the promise of `onAdd` is on its way, a press does nothing, so a double click adds one. Once the button says Added, a press adds another. Return the promise: a handler that returns nothing counts as done at once.",
    },
    {
      id: "missing",
      title: "When a choice is missing",
      text: "Don't disable the button until a size is chosen: nobody is told why it does nothing. Pass `choose`, and lead to the picker in `onUnavailablePress`.",
      code: '<AddToCartButton\n  availability={size ? "available" : "choose"}\n  onUnavailablePress={() => picker.current?.focus()}\n/>',
    },
    {
      id: "form",
      title: "In a form",
      text: 'With `type="submit"` and no `onAdd` it sends its form. Hand it the `status` of your request then, and it says the rest.',
      code: '<form action={formAction}>\n  <AddToCartButton type="submit" status={isPending ? "pending" : "idle"} />\n</form>',
    },
    {
      id: "quantity",
      title: "From a button to a quantity",
      text: "With `quantity` and `onQuantityChange` the first press adds one, and a stepper takes the button's place with the focus on its plus. Its bin takes the goods out and brings the button back. The two aren't equally wide: give them a column of their own in a list.",
    },
  ],
  props: [
    {
      component: "AddToCartButton",
      rows: props,
      inherits: {
        ...everyPropOf("button", "Base UI Button"),
        text: "The button, and ref with it, also takes every prop of",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline"],
      shape: ["label", "icon"],
      size: ["sm", "md", "lg"],
      state: [
        "idle",
        "pending",
        "added",
        "error",
        "choose",
        "pre-order",
        "sold out",
        "notify me",
        "in the cart",
      ],
    },
    except: [
      {
        when: { variant: ["secondary", "outline"], state: ["error", "in the cart"] },
        why: "An error and the stepper look the same whatever the button was.",
      },
      {
        when: { variant: ["secondary"], state: ["sold out", "notify me"] },
        why: "Sold out, the default look steps back to the secondary one.",
      },
      {
        when: { shape: ["icon"], state: ["in the cart"] },
        why: "The stepper has one shape.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action: "Adds it, tries again after an error, or leads to what is missing.",
    },
  ],
  accessibility:
    'One button, whose name begins with the words on it and ends with the goods: "Add to cart, Linen shirt". While it works it keeps the focus and is marked as disabled and busy. A screen reader hears once that the goods are in the cart when it is quiet, and at once that they could not be added. A round button without an `itemName` warns in development. When the stepper takes its place, a focus on the button goes to the plus, and from the bin back to the button.',
  motion:
    "Icon and words cross-fade over 200 ms, and change at once with reduced motion. The spinner comes after 150 ms, so that a quick answer doesn't flicker, and stands still with reduced motion. In the dark a soft light lies round the button while it says Added.",
} as const satisfies Item;
