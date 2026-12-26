import type { QuantityStepperOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<QuantityStepperOwnProps> = {
  value: { type: "number", description: "The quantity. Use it with onValueChange." },
  defaultValue: {
    type: "number",
    description:
      'The quantity at the start, and after a form\'s reset. Default: the least, or 0 with collapsed="zero".',
  },
  onValueChange: {
    type: "(value: number, details) => void",
    description:
      "Called after each press, and once a typed number is finished. details has the reason, increment, decrement, input or remove, and the event.",
  },
  min: {
    type: "number",
    default: "step",
    description: "The least.",
  },
  max: {
    type: "number",
    description:
      "The most, such as what is in stock. With 0 the Add button of collapsed adds nothing.",
  },
  step: {
    type: "number",
    default: "1",
    description:
      "What a press adds. Every quantity is a multiple of it, such as 6 for goods by the box.",
  },
  onRemove: {
    type: "() => void",
    description:
      "Turns the minus into a bin at the least quantity. The bin calls this, as a typed 0 does. onValueChange runs with it only with collapsed, with 0.",
  },
  collapsed: {
    type: '"never" | "zero"',
    default: '"never"',
    description: "With zero it is one round Add button at 0, and opens on a press.",
  },
  pending: {
    type: "boolean",
    default: "false",
    description: "Shows that the quantity is being saved. Nothing is locked.",
  },
  editable: {
    type: "boolean",
    default: "true",
    description: "Whether the number can be typed. With false there are only the buttons.",
  },
  unit: {
    type: "string | ((quantity: number) => string)",
    description:
      'What stands behind the number: a unit by its name in Intl, such as "kilogram", or a function that gives the word for a quantity.',
  },
  itemName: {
    type: "string",
    description: "What it is the quantity of. It goes into every name: Remove Linen shirt.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high, as a Button.",
  },
  variant: {
    type: '"outline" | "soft" | "ghost"',
    default: '"outline"',
    description: "A line around it, a soft fill, or neither until it is used.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Vertical has the plus on top.",
  },
  labels: {
    type: "Partial<QuantityStepperLabels>",
    description:
      "The words, each a function: quantity, increase, decrease, remove and add take the item's name, max and min the written limit, changed the new quantity and the item's name.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. The number is sent with a point in every language.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the number alone. It can be focused, and is sent.",
  },
};

export default {
  kind: "component",
  id: "quantity-stepper",
  title: "Quantity Stepper",
  description: "Changes how many of something are wanted, down to none, with a bin at one.",
  category: "commerce",
  keywords: [
    "quantity selector",
    "quantity input",
    "plus minus",
    "counter",
    "cart quantity",
    "stepper",
  ],
  imports: ["QuantityStepper"],
  size: {
    limit: 4300,
    why: "Holding a button, typing in any language, the bin, the Add button and what is said at the limits are all in the one control.",
  },
  usage:
    'export function ShirtQuantity() {\n  return <QuantityStepper name="quantity" itemName="Linen shirt" max={10} />;\n}',
  examples: [
    "quantity-stepper-basic",
    "quantity-stepper-removable",
    "quantity-stepper-collapsed",
    "quantity-stepper-by-the-box",
    "quantity-stepper-saved",
    "quantity-stepper-by-weight",
  ],
  exampleTitles: {
    "quantity-stepper-removable": "A bin at one",
    "quantity-stepper-collapsed": "An Add button at zero",
    "quantity-stepper-saved": "Only the last number is sent",
  },
  notes: [
    {
      id: "typing",
      title: "While a number is typed",
      text: "Clearing the field to write 12 changes nothing: `onValueChange` runs when the field is left or on Enter. An empty field goes back to the last number, one above `max` comes down to it and says so. A typed 0 takes the goods out when there is a bin, and is the least otherwise.",
    },
    {
      id: "saving",
      title: "Saving each change",
      text: "Don't disable it while a change is saved: that is what makes people press twice. Hand the value to `useOptimisticValue` with a `delay`, and its `pending` here. Five quick presses are then one request.",
      code: "const quantity = useOptimisticValue({ value: line.quantity, delay: 400, onCommit: save });\n\n<QuantityStepper\n  value={quantity.value}\n  onValueChange={quantity.set}\n  pending={quantity.pending}\n/>",
    },
    {
      id: "removing",
      title: "After the last one is removed",
      text: "`onRemove` only tells you. When you take the line away, the bin goes with the focus on it: move the focus to the next line, or to the heading of the cart.",
    },
    {
      id: "number-field",
      title: "Or a Number Field",
      text: "This is a control on goods. For any other number in a form, such as an age or a price, take `NumberField`: it can be empty and required, takes the keys as they are typed, and is as wide as the other fields.",
    },
  ],
  props: [
    {
      component: "QuantityStepper",
      rows: props,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around it, aria-label, aria-labelledby and aria-describedby to the control. In a Field it takes the label and the name from there. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "ghost"],
      size: ["sm", "md", "lg"],
      orientation: ["horizontal", "vertical"],
      state: [
        "default",
        "at the least",
        "removable",
        "at the most",
        "collapsed",
        "pending",
        "disabled",
      ],
    },
    except: [
      {
        when: { orientation: ["vertical"], state: ["collapsed"] },
        why: "One round button looks the same either way.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the minus, the number and the plus." },
    {
      keys: "Arrow up, Arrow down",
      action: "In the number: one step more or less. With Shift ten.",
    },
    { keys: "Home, End", action: "In the number: the least, and the most if there is a max." },
    {
      keys: "Enter",
      action:
        "In the number: takes what is typed. In a form it also submits, unless the number had to be changed.",
    },
  ],
  accessibility:
    "A group named after the goods, with a text field and two buttons, all of them tab stops. Each button says what it is about: Increase quantity of Linen shirt. At the most the plus keeps the focus, is marked as disabled and says why it does nothing. A screen reader hears the new quantity once the presses rest for half a second. The buttons are 32 px, and 24 px at the size `sm`.",
  motion:
    "The Add button widens over 150 ms, and at once with reduced motion. The ring of `pending` comes after 200 ms and breathes, or stands still with reduced motion.",
  variables: [
    {
      name: "--glowyx-quantity-stepper-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of the frame, of its buttons and of the number.",
      part: [
        "quantity-stepper-control",
        "quantity-stepper-decrement",
        "quantity-stepper-increment",
        "quantity-stepper-input",
      ],
    },
  ],
} as const satisfies Item;
