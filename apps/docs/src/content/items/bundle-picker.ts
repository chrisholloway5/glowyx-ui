import type {
  BundlePickerItemOwnProps,
  BundlePickerOwnProps,
  BundlePickerTotalOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<BundlePickerOwnProps> = {
  value: {
    type: "readonly string[] | null",
    description: "The ids of what is taken. Null takes only what is required.",
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "What is taken at the start, beside what is required, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string[], { event }) => void",
    description:
      "Called for each press with the ids of all that is taken, in the order of the items.",
  },
  layout: {
    type: '"row" | "list"',
    default: '"row"',
    description: "Pictures joined by plus signs, which wrap, or rows below each other.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description:
      "Pictures of 88 or 112px, in a list 40 or 56px, with the text and button to match.",
  },
  label: {
    type: "ReactNode",
    default: '"Often bought together"',
    description: "The title, which names the group.",
  },
  name: { type: "string", description: "Sends the ids of what is taken with a form." },
  disabled: { type: "boolean", default: "false", description: "Nothing can be changed." },
  currency: { type: "string", description: "The MoneyProvider's, when you leave it out." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the prices. The MoneyProvider's, or the visitor's.",
  },
  labels: {
    type: "Partial<BundlePickerLabels>",
    description: "The other words: required, total, add, choose, missing, tooFew and changed.",
  },
};

const item: PropDocs<BundlePickerItemOwnProps> = {
  value: { type: "string", description: "Its id in the value." },
  name: { type: "string", description: "What it is called. With the price it names the checkbox." },
  price: { type: "MoneyAmount", description: 'What one costs: 24 or "24.00".' },
  was: { type: "MoneyAmount | null", description: "What it cost before." },
  image: {
    type: "ReactNode",
    description:
      "The address of a picture, or a drawing of your own. Without one a placeholder shows.",
  },
  href: {
    type: "string",
    description: "The address of its page. The name is a link then, which doesn't tick the box.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "It can't be left out, as the product of the page itself.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be taken now. It is left out by itself and counts for nothing.",
  },
  reason: { type: "ReactNode", description: 'Why it can\'t be taken, such as "Sold out".' },
  missing: {
    type: "boolean | string",
    default: "false",
    description:
      'Whether something in children still has to be chosen, or what: "Choose a size". The button leads there then.',
  },
  children: { type: "ReactNode", description: "Its options, such as a select with sizes." },
};

const total: PropDocs<BundlePickerTotalOwnProps> = {
  total: {
    type: "MoneyAmount | null",
    description:
      "What all that is taken costs together, from your server. Without it, the exact sum of the prices.",
  },
  was: {
    type: "MoneyAmount | null",
    description: "What they cost one by one. Worked out from the items, when you leave it out.",
  },
  saving: {
    type: '"amount" | "percent" | null',
    default: '"amount"',
    description: "How what is saved is said. Null leaves it out.",
  },
  minItems: {
    type: "number",
    default: "2",
    description:
      "From how many things on total holds. With fewer the sum shows, and a line says why.",
  },
  pending: {
    type: "boolean",
    default: "false",
    description: "The new price is on its way: the last one stays, faded.",
  },
  onAdd: {
    type: "(value: string[]) => unknown",
    description: "Puts them in the cart. Return a promise. Without it there is no button.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onAdd threw. Without it that goes to the console.",
  },
  children: { type: "ReactNode", description: "A button of your own in place of ours." },
};

export default {
  kind: "component",
  id: "bundle-picker",
  title: "Bundle Picker",
  description: "Offers things that go together, each to take or leave, with one price for all.",
  category: "commerce",
  keywords: ["often bought together", "bundle", "cross-sell", "upsell", "set price", "kit"],
  imports: ["BundlePicker", "BundlePickerItem", "BundlePickerTotal"],
  usage:
    '<BundlePicker currency="EUR">\n  <BundlePickerItem value="camera" name="Compact camera" price="389.00" required />\n  <BundlePickerItem value="card" name="Memory card" price="24.00" />\n  <BundlePickerTotal />\n</BundlePicker>',
  examples: ["bundle-picker-basic", "bundle-picker-options", "bundle-picker-set-price"],
  exampleTitles: {
    "bundle-picker-options": "One needs a size",
    "bundle-picker-set-price": "Cheaper together",
  },
  notes: [
    {
      id: "unasked",
      title: "Nothing is taken unasked",
      text: "At first only the item with `required` is taken. Name the others in `defaultValue` if you want them ticked. People remember a shop that put things in their cart, and in some countries the law forbids it.",
    },
    {
      id: "set-price",
      title: "A price for the set",
      text: "Your server knows the discounts: ask it in `onValueChange` for the ids that are taken, set `pending` meanwhile, and pass what it says as `total`. The picker never works out a discount. If one fixed price holds for all of them only, say so with `minItems`, or it shows for two of three as well.",
      code: '<BundlePickerTotal total="419.00" minItems={3} onAdd={addToCart} />',
    },
    {
      id: "missing",
      title: "An item with sizes",
      text: "Put its options inside the item and set `missing` until one is chosen. The button then reads “Choose options” and moves the focus to the first control in there. An item that is left out asks for nothing.",
    },
    {
      id: "one",
      title: "Too few to be a bundle",
      text: "With one item it shows nothing at all, so you can pass what your shop recommends without counting it first.",
    },
  ],
  props: [
    {
      component: "BundlePicker",
      rows: props,
      inherits: {
        text: "Also takes any attribute of its fieldset. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "BundlePickerItem",
      rows: item,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "BundlePickerTotal", rows: total, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      layout: ["row", "list"],
      size: ["sm", "md"],
      state: ["all taken", "one left out", "working out the price", "one sold out"],
    },
  },
  size: {
    limit: 4300,
    why: "It draws an item in two arrangements and keeps the sum, the set price and what is missing in step, which three separate pieces could not.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next checkbox, link, option or button." },
    { keys: "Space", action: "Takes an item, or leaves it out." },
    { keys: "Enter", action: "Opens the page of an item, or presses the button." },
  ],
  accessibility:
    "A fieldset named by its title, with a checkbox for each item that is named by product and price. The product of the page is checked and out of use, with “This product” as the reason, and what is sold out says so. The plus signs are hidden. After a press the new total is read out politely, once the price has settled.",
  motion:
    "The picture of what is left out fades over 150 ms. With reduced motion it does so at once.",
  variables: [
    {
      name: "--glowyx-bundle-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the pictures.",
      part: "bundle-picker-picture",
    },
  ],
} as const satisfies Item;
