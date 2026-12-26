import type {
  OrderSummaryHeaderOwnProps,
  OrderSummaryOwnProps,
  OrderSummaryRowOwnProps,
  OrderSummaryTotalOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<OrderSummaryOwnProps> = {
  total: {
    type: "MoneyAmount | null",
    description:
      "What the whole order costs. OrderSummaryTotal shows it, and so does the bar. It is never worked out here.",
  },
  variant: {
    type: '"card" | "plain" | "receipt"',
    default: '"card"',
    description: "A card, no frame, or a slip of paper with a torn lower edge.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 13 or 14px." },
  busy: {
    type: "boolean",
    default: "false",
    description: "While new figures are on their way: the old ones stay and step back.",
  },
  announce: {
    type: "boolean",
    default: "false",
    description: "Has a screen reader say the new total once busy ends.",
  },
  collapsible: {
    type: '"never" | "phone" | "always"',
    default: '"never"',
    description:
      "Folds it to a bar with the total. phone does it only on a screen narrower than 768px. It needs an OrderSummaryHeader.",
  },
  open: { type: "boolean", description: "Whether it is unfolded, when you keep it yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is unfolded at first.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called for a press on the bar.",
  },
  labels: {
    type: "Partial<OrderSummaryLabels>",
    description:
      "The words: title, total, estimatedTotal, barTotal, barEstimatedTotal, pending, estimated, free, about, tax and announced.",
  },
};

const header: PropDocs<OrderSummaryHeaderOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Which heading it is, for the outline of your page.",
  },
};

const row: PropDocs<OrderSummaryRowOwnProps> = {
  label: {
    type: "ReactNode",
    description: 'What it is for, such as "Delivery".',
  },
  value: { type: "MoneyAmount | null", description: "The amount." },
  children: {
    type: "ReactNode",
    description: 'Words in place of an amount, such as "Collected in the shop".',
  },
  tone: {
    type: '"default" | "discount" | "muted"',
    default: '"default"',
    description:
      "discount is taken off: it has a minus, whether value has one or not. muted steps back.",
  },
  pending: {
    type: "boolean",
    default: "false",
    description: "The amount isn't known yet. The row says so, and the total is called estimated.",
  },
  estimated: {
    type: "boolean",
    default: "false",
    description: "The amount may still change. The total is called estimated then.",
  },
  free: {
    type: "boolean",
    default: "false",
    description: "Says Free for 0, as fits delivery and not tax.",
  },
  hint: { type: "ReactNode", description: "An explanation, behind an info button." },
  rows: {
    type: "OrderSummaryRowOwnProps[]",
    description: "What the amount is made of. The label is a button then that shows it.",
  },
};

const total: PropDocs<OrderSummaryTotalOwnProps> = {
  value: {
    type: "MoneyAmount | null",
    description: "Without it, the total of the OrderSummary.",
  },
  was: {
    type: "MoneyAmount | null",
    description: "What it was before, crossed out. Shown only when it is higher.",
  },
  label: {
    type: "ReactNode",
    description:
      "Default Total, or Estimated total while a row is pending or estimated. With your own words it stays the same.",
  },
  currencyCode: {
    type: "boolean",
    default: "false",
    description: "Writes EUR beside the sign, for a shop that sells in several countries.",
  },
  tax: {
    type: "MoneyAmount | null",
    description: 'The tax in it, which adds "Including €8.40 tax".',
  },
};

export default {
  kind: "component",
  id: "order-summary",
  title: "Order Summary",
  description: "What an order costs, row by row: goods, discount, delivery, tax and the total.",
  category: "commerce",
  keywords: ["cart total", "checkout summary", "price breakdown", "receipt", "subtotal"],
  imports: [
    "MoneyProvider",
    "OrderSummary",
    "OrderSummaryHeader",
    "OrderSummaryRow",
    "OrderSummaryRows",
    "OrderSummaryTotal",
  ],
  usage:
    '<MoneyProvider currency="EUR">\n  <OrderSummary total="63.90">\n    <OrderSummaryHeader />\n    <OrderSummaryRows>\n      <OrderSummaryRow label="3 items" value="59.00" />\n      <OrderSummaryRow label="Delivery" value="4.90" free />\n    </OrderSummaryRows>\n    <OrderSummaryTotal tax="10.20" />\n  </OrderSummary>\n</MoneyProvider>',
  examples: [
    "order-summary-basic",
    "order-summary-estimated",
    "order-summary-with-lines",
    "order-summary-on-a-phone",
    "order-summary-two-rates",
    "order-summary-receipt",
  ],
  exampleTitles: {
    "order-summary-estimated": "Delivery not known yet",
    "order-summary-with-lines": "The goods above the figures",
    "order-summary-on-a-phone": "A bar that opens",
    "order-summary-two-rates": "Two rates of tax",
  },
  notes: [
    {
      id: "sum",
      title: "It adds nothing up",
      text: "The figures are your server's, so that this page and the bill say the same. In development it warns when the rows with a `value` don't make the total. A discount counts as taken off, and nothing is said while a row is `pending` or the summary is `busy`. A remark that isn't part of the sum belongs in `OrderSummaryNote`, or in a row with words as children.",
    },
    {
      id: "tax",
      title: "With tax or without",
      text: "Where prices include the tax, it is a remark below the total: pass `tax` to `OrderSummaryTotal`. Where it comes on top, it is a row above the total.",
    },
    {
      id: "unknown",
      title: "Costs that aren't known yet",
      text: "Give delivery a row from the start, with `pending`. It says that the amount is worked out at the next step, and the total is called estimated. Costs that turn up at the end are the main reason why people leave a cart.",
    },
    {
      id: "sticky",
      title: "Beside a long form",
      text: "On a wide screen it can stay in view beside the checkout. Its column has to be as high as the form, which `self-start` on the summary makes room for.",
      code: '<OrderSummary total="63.90" collapsible="phone" className="self-start md:sticky md:top-6">\n  <OrderSummaryHeader />\n  <OrderSummaryTotal />\n</OrderSummary>',
    },
  ],
  props: [
    {
      component: "OrderSummary",
      rows: { ...props, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Renders a section, and also takes any attribute of it. The currency comes from MoneyProvider. More on render in",
      },
    },
    {
      component: "OrderSummaryHeader",
      rows: { ...header, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "OrderSummaryRow",
      rows: { ...row, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "OrderSummaryTotal",
      rows: { ...total, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Renders a dl, and also takes any attribute of it. More on render in",
      },
    },
    {
      component: "OrderSummaryLines, OrderSummaryRows, OrderSummaryNote",
      rows: { render: renderRow },
      inherits: partsNote,
    },
  ],
  variants: {
    axes: {
      variant: ["card", "plain", "receipt"],
      size: ["sm", "md"],
      state: ["complete", "estimated", "busy", "collapsed"],
    },
  },
  size: {
    limit: 4300,
    why: "Seven parts, a bar that folds, break-downs and hints, and the check of the sum in development.",
  },
  keyboard: [
    { keys: "Enter or Space on the bar", action: "Unfolds the summary, or folds it." },
    {
      keys: "Enter or Space on a row with a break-down",
      action: "Shows what the amount is made of.",
    },
    { keys: "Enter or Space on an info button", action: "Opens its explanation. Esc closes it." },
  ],
  accessibility:
    'A section named by its heading. The rows are a description list, so "Delivery" and "€4.90" are read together. A discount has the minus of the language and its label, not only a colour. The bar is a button that says whether it is unfolded, and its name holds the total: "Order summary, total €64.90". The total isn\'t read out by itself when it changes. With `announce` it is, once, after `busy` ends. Info buttons open by touch too.',
  motion:
    "Only the arrows turn, over 150 ms, and the figures fade to grey while new ones are on their way. With reduced motion both change at once.",
  variables: [
    {
      name: "--glowyx-order-summary-pad",
      default: "1.25rem",
      description: "The space inside the card.",
    },
    {
      name: "--glowyx-order-summary-gap",
      default: "0.625rem",
      description: "The space between two rows of the sums.",
      part: "order-summary-rows",
    },
  ],
} as const satisfies Item;
