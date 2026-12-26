import type {
  VariantOptionOwnProps,
  VariantOptionValueOwnProps,
  VariantPickerChangeDetails,
  VariantPickerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerProps: PropDocs<VariantPickerOwnProps> = {
  options: {
    type: "readonly ProductOption[]",
    description:
      "Required. What can be chosen, in the order in which it is drawn: { name, label, values }. A value is { value, label, color, image }, and color may be a list for a thing in two tones.",
  },
  variants: {
    type: "readonly ProductVariant[]",
    description:
      "Required. What there is: { id, options, available, price }, with more fields of your own. Hand in the same list at each render. With an empty one everything can be had.",
  },
  value: {
    type: "Record<string, string | null>",
    description: "The chosen value of each option by the option's name, when you control it.",
  },
  defaultValue: {
    type: "Record<string, string | null>",
    default: "{}",
    description: "What is chosen at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details: VariantPickerChangeDetails) => void",
    description:
      "Runs with all that is chosen, once for each press, also when it moves another option.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Chips and lists of 32, 40 or 44px, swatches of 24, 32 or 40, pictures of 48, 64 or 80.",
  },
  maxVisible: {
    type: "number",
    description:
      "How many values of an option show at first. The rest are behind a button, but never the chosen one.",
  },
  unavailable: {
    type: '"mark" | "hide"',
    default: '"mark"',
    description:
      "\"hide\" leaves out the values that can't be bought in any combination. What only doesn't go with the other choices is always there, marked.",
  },
  announce: {
    type: "boolean",
    default: "true",
    description: "Says the variant, its price and its stock to screen readers after a change.",
  },
  stockText: {
    type: "(variant) => string | undefined",
    description: 'What is said about a variant\'s stock, such as "only 2 left".',
  },
  currency: {
    type: "string",
    description:
      "The currency of the prices it says. Default: that of a MoneyProvider. Without one, no price is said.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the prices. Default: that of a MoneyProvider, else the visitor's.",
  },
  name: {
    type: "string",
    description: "Sends the chosen variant's id with a form, under this name. A Field's name wins.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description:
      "Holds the form back until a variant is chosen. With an empty list of variants there is never one: then check the value yourself.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes everything out of use." },
  labels: {
    type: "Partial<VariantPickerLabels>",
    description:
      "The words, for another language: soldOut, notMade, changedFrom, choose, more, moreName and message.",
  },
  children: {
    type: "ReactNode",
    description:
      "A VariantOption for each option, to arrange them yourself. Without it all of them are drawn.",
  },
};

const details: PropDocs<VariantPickerChangeDetails> = {
  variant: {
    type: "ProductVariant | undefined",
    description:
      "What is chosen now, with your own fields. undefined while an option is missing or there is no such variant.",
  },
  changed: {
    type: "string[]",
    description: "The names of the options that have another value now, the pressed one first.",
  },
  event: { type: "Event", description: "The browser's own event." },
  cancel: { type: "() => void", description: "Leaves everything as it was." },
};

const optionProps: PropDocs<VariantOptionOwnProps> = {
  name: { type: "string", description: "Required. Which of the picker's options." },
  look: {
    type: '"chip" | "swatch" | "picture" | "select"',
    description:
      "Default: swatch when the values have a colour, picture when they have an image, else chip.",
  },
  maxVisible: { type: "number", description: "As on VariantPicker, for this option alone." },
  action: {
    type: "ReactNode",
    description: "Stands at the end of the label's line, such as a link to the size guide.",
  },
  children: {
    type: "ReactNode",
    default: "the label and the values",
    description:
      "VariantOptionLabel and VariantOptionValues, with something of yours between them.",
  },
};

const valueProps: PropDocs<VariantOptionValueOwnProps> = {
  value: { type: "string", description: "Required. Which of the option's values." },
};

export default {
  kind: "component",
  id: "variant-picker",
  title: "Variant Picker",
  description: "Chooses colour, size and other options of a product, and shows what is left.",
  category: "commerce",
  keywords: [
    "product options",
    "size selector",
    "colour swatches",
    "sku",
    "sold out",
    "product page",
    "shop",
  ],
  imports: ["VariantPicker"],
  usage: `const options = [
  { name: "Colour", values: [{ value: "Rust", color: "#a8452a" }, { value: "Moss", color: "#5c6b3c" }] },
  { name: "Size", values: [{ value: "S" }, { value: "M" }] },
];

const variants = [
  { id: "shirt-1", options: { Colour: "Rust", Size: "S" }, price: 49 },
  { id: "shirt-2", options: { Colour: "Rust", Size: "M" }, price: 49, available: false },
  { id: "shirt-3", options: { Colour: "Moss", Size: "M" }, price: 52 },
];

export function ShirtOptions() {
  return <VariantPicker name="article" currency="EUR" options={options} variants={variants} />;
}`,
  examples: [
    "variant-picker-basic",
    "variant-picker-pictures",
    "variant-picker-folded",
    "variant-picker-impossible-pairs",
    "variant-picker-arranged",
    "variant-picker-in-a-form",
  ],
  exampleTitles: {
    "variant-picker-basic": "Colour and size",
    "variant-picker-pictures": "Patterns as small pictures",
    "variant-picker-folded": "Thirty colours, ten at first",
    "variant-picker-impossible-pairs": "A pair that was never made",
    "variant-picker-arranged": "Your own order, a list and a size guide",
    "variant-picker-in-a-form": "In a form",
  },
  notes: [
    {
      id: "pairs",
      title: "What doesn't go together",
      text: "Everything can be pressed. When a value isn't made with the others, it stays and the others move to the nearest variant there is; the label says what they were before. Somebody who goes on through the colours gets their size back as soon as a colour has it. `details.changed` names what moved.",
    },
    {
      id: "nothing-chosen",
      title: "Nothing is chosen for people",
      text: "Until every option has a value, `details.variant` is `undefined`. Pass a `defaultValue` for the colour of the photograph, but leave the size open: one that nobody chose is ordered by mistake. An option with a single value is text and counts as chosen.",
      code: '<VariantPicker options={options} variants={variants} defaultValue={{ Colour: "Rust" }} />',
    },
    {
      id: "sold-out",
      title: "Sold out can be chosen",
      text: "A sold-out variant is given back as any other, and a form sends its `id`, so that you can offer to write when it is back. Look at `variant.available` before you sell it.",
      code: '<Button disabled={!variant}>\n  {variant?.available === false ? "Tell me when it is back" : "Add to basket"}\n</Button>',
    },
    {
      id: "same-list",
      title: "Keep the lists still",
      text: "Make `variants` outside the component or with `useMemo`. The picker looks through a list once and remembers it, and a new list at every render is looked through again.",
    },
  ],
  props: [
    {
      component: "VariantPicker",
      rows: { ...pickerProps, className: classNameRow },
      inherits: {
        ...renderNote("div"),
        text: "Also takes any div attribute, but not render. More in",
      },
    },
    { component: "VariantPickerChangeDetails", rows: details },
    { component: "VariantOption", rows: optionProps, inherits: renderNote("div") },
    { component: "VariantOptionValue", rows: valueProps },
  ],
  variants: {
    axes: {
      look: ["chip", "swatch", "picture", "select"],
      size: ["sm", "md", "lg"],
      state: ["default", "chosen", "sold out", "not made", "disabled"],
    },
    except: [
      {
        when: { look: ["select"], state: ["sold out", "not made"] },
        why: "A closed list looks the same: the values say it once it is open.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next option, or to the button that shows the rest." },
    { keys: "Arrow keys", action: "Move through the values of an option, and choose." },
    { keys: "Space", action: "Chooses the value. On a list, opens it." },
  ],
  accessibility:
    'Each option is a radio group with its own name, or a list with `look="select"`. The name of a value holds its state: "XL, sold out", "Blue, not made in XL". The label\'s line shows the chosen name, and the name of the value that a mouse or the keys are at, since a dot can\'t tell rust from brick. A chosen value has a line around it and a tick, one that is sold out a line through it, one that isn\'t made a dashed border: never a colour alone. After a change one polite message gives the variant, its price and its stock. In forced colours the swatches keep their colours.',
  motion: "Borders change in 150 ms; with reduced motion at once.",
  size: {
    limit: 5100,
    why: "Four looks, the rules for pairs that were never made, folding, the message and the form, in one file.",
  },
  variables: [
    {
      name: "--glowyx-variant-picker-radius",
      type: "radius",
      default: "min(calc(var(--radius) * 0.625), 0.75rem)",
      description: "The corner of a chip and of a picture.",
      part: ["variant-option-value", "variant-option-picture"],
    },
    {
      name: "--glowyx-variant-picker-picture-size",
      default: "4rem",
      description: "How large a picture to choose by is.",
      part: "variant-option-picture",
    },
    {
      name: "--glowyx-variant-picker-gap",
      default: "0.5rem",
      description: "The space between two values of an option.",
      part: "variant-option-values",
    },
  ],
} as const satisfies Item;
