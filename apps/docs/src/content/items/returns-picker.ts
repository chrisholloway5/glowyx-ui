import type {
  ReturnsPickerItemOwnProps,
  ReturnsPickerOwnProps,
  ReturnsPickerSummaryOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ReturnsPickerOwnProps> = {
  items: {
    type: "ReturnsPickerProduct[]",
    description:
      "The things of the order: id, name, quantity, and if you like image, options, price, returnable, until and blocked. Leave in what can't go back.",
  },
  value: {
    type: "ReturnsPickerLine[]",
    description: "What goes back: { id, quantity, reason, note, photos } for each thing.",
  },
  defaultValue: {
    type: "ReturnsPickerLine[]",
    description: "What is ticked at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, { event }) => void",
    description:
      "Called for each change, with everything that goes back, in the order of the list.",
  },
  reasons: {
    type: "{ value, label, note?, photo? }[]",
    description:
      'What people can say about why. note and photo are "none", "optional" or "required", and are asked for only with that reason.',
  },
  reasonRequired: {
    type: "boolean",
    default: "false",
    description: "Whether a reason has to be given.",
  },
  outcomes: {
    type: "{ value, label, detail? }[]",
    description: "What people can get for it, such as money or credit. One has to be chosen.",
  },
  outcome: { type: "string | null", description: "Which of them is chosen." },
  defaultOutcome: {
    type: "string | null",
    default: "null",
    description: "Which of them is chosen at the start.",
  },
  onOutcomeChange: {
    type: "(outcome, { event }) => void",
    description: "Called when one of them is chosen.",
  },
  renderItem: {
    type: "(item) => ReactNode",
    description: "Draws a row yourself, as a ReturnsPickerItem with what you put in it.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Pictures of 56 or 40px, and the room around them.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 13 or 14px." },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether a form is held back while nothing is ticked.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be changed, and a form gets nothing.",
  },
  name: {
    type: "string",
    description:
      'The start of the names in a form: "returns" gives returns[0].id, returns[0].quantity, .reason, .note and .photos.',
  },
  outcomeName: {
    type: "string",
    default: '"outcome"',
    description: "The name of the outcome in a form.",
  },
  currency: { type: "string", description: "The MoneyProvider's, when you leave it out." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of prices and days. The MoneyProvider's, or the visitor's.",
  },
  labels: {
    type: "Partial<ReturnsPickerLabels>",
    description:
      "The words, among them title, returnAll, returned, until, nothing, reason, note, photos and noRefund.",
  },
  quantityLabels: {
    type: "Partial<QuantityStepperLabels>",
    description: "The words of the steppers.",
  },
  children: {
    type: "ReactNode",
    description:
      "A ReturnsPickerSummary, a button. It stands beside the list where there is room, else below it.",
  },
};

const item: PropDocs<ReturnsPickerItemOwnProps> = {
  item: { type: "ReturnsPickerProduct", description: "What renderItem got." },
  children: {
    type: "ReactNode",
    default: "<ReturnsPickerReason />",
    description: "What opens below the quantity once the row is ticked.",
  },
};

const summary: PropDocs<ReturnsPickerSummaryOwnProps> = {
  total: {
    type: "MoneyAmount | null",
    description: "The refund. It is never worked out here.",
  },
  rows: {
    type: "OrderSummaryRowOwnProps[]",
    description: "What it is made of: label, value, hint. What is taken off has a minus.",
  },
  announce: {
    type: "boolean",
    default: "true",
    description: "Has a screen reader say a new refund.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below: when the money comes, the button.",
  },
};

export default {
  kind: "component",
  id: "returns-picker",
  title: "Returns Picker",
  description: "Picks what to send back from an order: which, how many, why, and what comes back.",
  category: "commerce",
  keywords: ["returns", "refund", "exchange", "send back", "rma", "order return"],
  imports: ["ReturnsPicker", "ReturnsPickerSummary"],
  usage:
    '<ReturnsPicker\n  items={[{ id: "shirt", name: "Linen shirt", quantity: 2, price: "49.00" }]}\n  reasons={[{ value: "size", label: "It doesn\'t fit" }]}\n  currency="EUR"\n  name="returns"\n  required\n>\n  <ReturnsPickerSummary total="98.00" />\n</ReturnsPicker>',
  examples: [
    "returns-picker-basic",
    "returns-picker-exchange",
    "returns-picker-damaged",
    "returns-picker-refund",
    "returns-picker-too-late",
  ],
  exampleTitles: {
    "returns-picker-exchange": "Another size instead",
    "returns-picker-damaged": "A picture of the damage",
    "returns-picker-refund": "A refund from your server",
    "returns-picker-too-late": "Past its day",
  },
  notes: [
    {
      id: "form",
      title: "In a form",
      text: 'Put it in a `Form`, which holds back what lacks a reason, a note or a picture, and moves the focus there. With `name="returns"` it sends `returns[0].id`, `returns[0].quantity`, `returns[0].reason`, `returns[0].note` and `returns[0].photos`, the pictures as files. What your server says about `returns[0].reason` shows in that row.',
    },
    {
      id: "left",
      title: "What can go back",
      text: "`returnable` is how many are left: of three bought and one sent back already, two. What can't go back stays in the list with your words in `blocked`, since a row that is missing looks like a mistake. `until` is a plain day and is only shown. Whether it has passed is for your server to say, by `blocked`: the clock of a visitor may be wrong.",
    },
    {
      id: "refund",
      title: "The refund is yours",
      text: "The picker doesn't know about vouchers, set prices and postage, so it never works out a refund. Pass `busy` while you ask your server: the old figures stay and step back. Give each thing you take off a row of its own, so that nobody finds out only from the bank.",
    },
    {
      id: "keeps",
      title: "What it remembers",
      text: "A row that is unticked and ticked again still has its quantity, reason, note and pictures. The value holds only what is ticked, and a note or pictures only while the reason asks for them.",
    },
    {
      id: "rows",
      title: "More in a row",
      text: "With `renderItem` you draw a `ReturnsPickerItem` and put into it what opens: a `ReturnsPickerReason`, and for an exchange a choice of sizes. Give its fields names of their own.",
    },
  ],
  props: [
    {
      component: "ReturnsPicker",
      rows: props,
      inherits: {
        text: "Also takes any attribute of a",
        label: "div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "ReturnsPickerSummary",
      rows: summary,
      inherits: {
        text: "Also takes busy, variant, labels and every other prop of",
        label: "Order Summary",
        href: "/docs/components/order-summary/",
      },
    },
    {
      component: "ReturnsPickerItem",
      rows: item,
      inherits: {
        text: "Also takes any attribute of an",
        label: "li",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/li",
      },
    },
    {
      component: "ReturnsPickerReason",
      rows: { className: classNameRow },
      inherits: {
        text: "Asks for the reason, the note and the pictures. Takes any attribute of a",
        label: "div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      density: ["comfortable", "compact"],
      size: ["sm", "md"],
      state: [
        "nothing ticked",
        "some ticked",
        "all ticked",
        "with blocked goods",
        "working out the refund",
      ],
    },
  },
  size: {
    limit: 7000,
    why: "The list with its rows, the questions that open in them, the pictures, the outcomes and the summary.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the rows, and through what a ticked row has opened." },
    { keys: "Space", action: "Ticks a row or all of them, or takes the tick back." },
    { keys: "Enter or Space on Pictures", action: "Opens the choice of files, or the camera." },
    { keys: "Arrow keys", action: "Move among the outcomes and choose." },
  ],
  accessibility:
    'A list in a group with a name. Each checkbox is named by the product, its choices and how many were bought: "Wool socks 3 bought". What opens follows directly and is a group with the name of the product. What can\'t go back has a disabled checkbox, described by the reason. Return all has a mixed state. A new refund is said once it has settled, and an error stands at its row and takes the focus.',
  motion:
    "What a row asks opens over 200 ms, and the row takes on its colour in 150 ms. With reduced motion both are there at once. An old refund fades to grey while a new one is worked out.",
  variables: [
    {
      name: "--glowyx-returns-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame round the things to send back.",
      part: ["returns-picker-item", "returns-picker-box"],
    },
    {
      name: "--glowyx-returns-picker-gap",
      default: "1.5rem",
      description: "The space between two steps.",
      part: "returns-picker-main",
    },
  ],
} as const satisfies Item;
