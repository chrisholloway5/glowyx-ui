import type { AddOnGroupOwnProps, AddOnOptionOwnProps, AddOnPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AddOnPickerOwnProps> = {
  value: {
    type: "Record<string, Record<string, number>>",
    description:
      "How many of each option are chosen, by group: { toppings: { olives: 1 } }. What isn't chosen isn't in it.",
  },
  defaultValue: {
    type: "Record<string, Record<string, number>>",
    description: "What is chosen at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, { valid, extra, event }) => void",
    description:
      'Called for each change. extra is what the choices add to the price, exact to the cent: "3.50". valid says whether every group has what it asks for.',
  },
  layout: {
    type: '"rows" | "chips" | "cards"',
    default: '"rows"',
    description:
      "Rows with the price at their end, chips for short lists, or cards with a picture. A group can have its own.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 36 or 44px." },
  showLimits: {
    type: "boolean",
    default: "true",
    description: "Shows the rule of each group beside its name, and how far it is met.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be chosen, and a form gets nothing.",
  },
  currency: { type: "string", description: "The MoneyProvider's, when you leave it out." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the prices. The MoneyProvider's, or the visitor's.",
  },
  labels: {
    type: "Partial<AddOnPickerLabels>",
    description:
      "The words: rule, chosen, limit, optionLimit, missing, tooMany, includedRule, included, someIncluded, none, plus and minus.",
  },
  quantityLabels: {
    type: "Partial<QuantityStepperLabels>",
    description: "The words of the steppers, with type amounts.",
  },
  actionsRef: {
    type: "Ref<{ validate: () => boolean }>",
    description:
      "validate marks every group that lacks something, moves the focus to the first, and says whether all is well.",
  },
};

const group: PropDocs<AddOnGroupOwnProps> = {
  name: {
    type: "string",
    description: "Its name in the value and in a form. Each group of a picker has another.",
  },
  label: { type: "string", description: 'What is chosen here, such as "Toppings".' },
  min: { type: "number", default: "0", description: "How many have to be chosen." },
  max: {
    type: "number",
    description: "How many can be. With 1 the options are radio buttons.",
  },
  included: {
    type: "number",
    default: "0",
    description: "So many of those with a price are free. A line below the name says so.",
  },
  freeRule: {
    type: '"dearest" | "first"',
    default: '"dearest"',
    description: "Which of them are free: the dearest, or those that were chosen first.",
  },
  type: {
    type: '"single" | "multiple" | "amounts"',
    default: '"multiple"',
    description: "One of them, some of them, or more than one of each. With max={1} it is single.",
  },
  layout: {
    type: '"rows" | "chips" | "cards"',
    description: "Another layout than the picker's. Amounts have no chips: they stay rows.",
  },
};

const option: PropDocs<AddOnOptionOwnProps> = {
  value: { type: "string", description: "What stands for it in the value." },
  label: { type: "string", description: 'What it is, such as "Olives".' },
  price: {
    type: "MoneyAmount",
    description: 'What it adds to the price: "1.50", or "-1.00" for what makes it cheaper.',
  },
  detail: {
    type: "ReactNode",
    description: 'A few words below the name, such as "Contains nuts". Chips leave it out.',
  },
  image: {
    type: "ReactNode",
    description: "The address of a picture, or a drawing of your own. Only cards show it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "It can't be chosen now, nor taken out: leave what is sold out out of the value you start with. It keeps its place.",
  },
  reason: { type: "ReactNode", description: 'Why it can\'t, such as "Sold out".' },
  max: { type: "number", description: 'The most of this one, with type="amounts".' },
  children: {
    type: "ReactNode",
    description: "An AddOnGroup, or more, that opens below once this is chosen.",
  },
};

export default {
  kind: "component",
  id: "add-on-picker",
  title: "Add-on Picker",
  description: "Adds extras to a dish or a product within limits, each with its price.",
  category: "commerce",
  keywords: ["extras", "toppings", "modifiers", "options", "food ordering", "upsell"],
  imports: ["AddOnGroup", "AddOnOption", "AddOnPicker"],
  usage:
    '<AddOnPicker currency="EUR">\n  <AddOnGroup name="toppings" label="Toppings" max={3}>\n    <AddOnOption value="olives" label="Olives" price="1.50" />\n    <AddOnOption value="ham" label="Ham" price="2.00" />\n  </AddOnGroup>\n</AddOnPicker>',
  examples: [
    "add-on-picker-basic",
    "add-on-picker-included",
    "add-on-picker-amounts",
    "add-on-picker-nested",
    "add-on-picker-cards",
  ],
  exampleTitles: {
    "add-on-picker-included": "Three are free",
    "add-on-picker-amounts": "More than one of each",
    "add-on-picker-nested": "A choice that asks another",
  },
  notes: [
    {
      id: "price",
      title: "The price is a difference",
      text: "`price` is what an option adds, and `extra` in `onValueChange` is the exact sum of them, as text. Add it to the price of the dish with `sumMoney`. It comes with the first change, so with something chosen from the start, start with its price too. It is for showing: work out again on your server what is to be paid.",
      code: '<AddOnPicker onValueChange={(value, { extra }) => setExtra(extra)}>…</AddOnPicker>\n<Price value={sumMoney(["9.50", extra], "EUR")} />',
    },
    {
      id: "validate",
      title: "Before it goes in the cart",
      text: "Nothing is marked as missing while people are still choosing. Call `validate()` when they press your button: every group that lacks something says how much, and the focus goes to the first one. Inside a `Form` the same happens when it is sent.",
      code: "const picker = useRef<AddOnPickerActions>(null);\n\n<AddOnPicker actionsRef={picker}>…</AddOnPicker>\n<Button onClick={() => picker.current?.validate() && addToCart()}>Add to cart</Button>",
    },
    {
      id: "nested",
      title: "Groups in an option",
      text: "A group inside an option opens below it. When the option is taken out, what was chosen there leaves the value and the price too, and it is there again when the option comes back. In a group of amounts it counts once for each: two coffees with oat milk pay for the milk twice.",
    },
    {
      id: "first",
      title: "Which are free",
      text: '`freeRule="first"` goes by the order in which options were chosen, which is the order of the keys in the value. JavaScript puts keys that are whole numbers first, so give the options names such as `"olives"` and not `"17"`.',
    },
    {
      id: "form",
      title: "In a form",
      text: 'Each group is sent under its `name`, once for each thing chosen: `data.getAll("dips")` is `["garlic", "garlic", "chilli"]`. A server\'s errors are shown by the same names.',
    },
  ],
  props: [
    {
      component: "AddOnPicker",
      rows: props,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "AddOnGroup",
      rows: group,
      inherits: {
        text: "Also takes any attribute of its fieldset. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "AddOnOption",
      rows: option,
      inherits: {
        text: "Also takes any attribute of its row, chip or card. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
  ],
  variants: {
    axes: {
      layout: ["rows", "chips", "cards"],
      type: ["single", "multiple", "amounts"],
      size: ["sm", "md"],
      state: ["open", "rule met", "at the limit", "missing a choice"],
    },
    except: [
      { when: { layout: ["chips"], type: ["amounts"] }, why: "Amounts have no chips." },
      {
        when: { type: ["single"], state: ["at the limit"] },
        why: "One is all there is to choose, so its rule is met then.",
      },
    ],
  },
  size: {
    limit: 6600,
    why: "Three parts that share one set of rules: radio buttons, checkboxes and steppers, each as rows, chips and cards.",
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the next checkbox or stepper, or to the next set of radio buttons.",
    },
    { keys: "Space", action: "Chooses an option, or takes it out." },
    { keys: "Arrow keys", action: "Move among radio buttons and choose." },
    { keys: "Enter or Space on plus and minus", action: "Changes how many of one there are." },
  ],
  accessibility:
    'Each group is named by its label and its rule: "Toppings, 2 of 3 chosen". The price is in the name of an option: "Olives, plus €1.50". At the limit nothing is taken out of use: a press says what to do first, on the page and to a screen reader. What is missing is a text linked to the group and its options, and the focus goes there. An option that is sold out keeps its row and is read with the reason.',
  motion:
    "What opens below an option fades in over 150 ms. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-add-on-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame round the rows, and of the cards.",
      part: ["add-on-list", "add-on-option"],
    },
    {
      name: "--glowyx-add-on-picker-gap",
      default: "1.5rem",
      description: "The space between two groups.",
    },
  ],
} as const satisfies Item;
