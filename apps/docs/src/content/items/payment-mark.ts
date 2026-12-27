import type { PaymentMarkOwnProps, PaymentMarksOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const markProps: PropDocs<PaymentMarkOwnProps> = {
  kind: {
    type: '"card" | "bank" | "wallet" | "invoice" | "later" | "cash" | "gift-card" | "transfer" | "coin"',
    default: '"card"',
    description:
      "The way to pay, which sets the icon. A word that isn't one of these, such as a new one from your provider, is drawn as a card.",
  },
  label: {
    type: "string",
    description:
      "Its name, for a mark that stands alone. Beside a written name leave it out: the mark is then hidden from screen readers.",
  },
  initials: {
    type: "string",
    description: "Two to four letters in place of the icon. More are cut.",
  },
  children: {
    type: "ReactNode",
    description:
      'An official mark that you may use, as an <img alt=""> or an <svg>. It is fitted into the box on white, and never tinted. While a picture is missing the icon shows.',
  },
  variant: {
    type: '"plain" | "outline" | "mono"',
    default: '"plain"',
    description:
      "A small card with a faint line, one with a clear line, or the icon alone in the colour of the text. Your own mark keeps its white box in all of them.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The box: 28 by 18, 38 by 24 or 50 by 32px. It grows with the text size.",
  },
};

const marksProps: PropDocs<PaymentMarksOwnProps> = {
  label: {
    type: "string",
    default: '"We accept"',
    description: "The name of the list, for screen readers.",
  },
  max: {
    type: "number",
    default: "6",
    description: "At most so many are drawn, and the rest are a number: +3.",
  },
  moreLabel: {
    type: "(count: number, names: string[]) => string",
    default: '"and 2 more: Cash, Invoice"',
    description:
      "What a screen reader says for the number, and what it shows under a mouse. It gets the labels of the marks that aren't drawn.",
  },
  children: { type: "ReactNode", description: "The marks, each with its label." },
};

export default {
  kind: "component",
  id: "payment-mark",
  title: "Payment Mark",
  description: "A small neutral mark for a way to pay: card, bank, wallet, invoice or cash.",
  category: "commerce",
  keywords: ["payment icons", "credit card", "we accept", "checkout", "wallet", "payment logos"],
  imports: ["PaymentMark", "PaymentMarks"],
  usage:
    'export function WeAccept() {\n  return (\n    <PaymentMarks>\n      <PaymentMark kind="card" label="Card" />\n      <PaymentMark kind="bank" label="Direct debit" />\n      <PaymentMark kind="invoice" label="Invoice" />\n    </PaymentMarks>\n  );\n}',
  examples: [
    "payment-mark-row",
    "payment-mark-all",
    "payment-mark-saved-card",
    "payment-mark-your-own",
    "payment-mark-footer",
  ],
  exampleTitles: {
    "payment-mark-row": "What a shop accepts",
    "payment-mark-all": "Every kind",
    "payment-mark-saved-card": "Letters for a saved card",
    "payment-mark-your-own": "An official mark",
    "payment-mark-footer": "Plain, in a footer",
  },
  notes: [
    {
      id: "official-marks",
      title: "Logos of payment brands",
      text: 'There are none in this library. They are trademarks, with rules about their colours, their size and the room around them, and copies in icon sets are often old. Your payment provider and the brands themselves offer the current files and their rules: search for the brand\'s name and "brand guidelines". Then put the file in the mark.',
      code: '<PaymentMark label="Example Pay">\n  <img src="/marks/example-pay.svg" alt="" />\n</PaymentMark>',
    },
    {
      id: "own-ground",
      title: "White in dark mode too",
      text: "Such marks may not be tinted, so yours stands on white in every mode, in forced colours too. If its owner gives out one for dark pages, bring its ground with a class on the `img`, such as `dark:bg-black`, and change the file with it.",
    },
  ],
  props: [
    { component: "PaymentMark", rows: markProps, inherits: renderNote("span") },
    {
      component: "PaymentMarks",
      rows: marksProps,
      inherits: { ...renderNote("span"), text: "Also takes any ul attribute. More on render in" },
    },
  ],
  variants: {
    axes: {
      kind: ["card", "bank", "wallet", "invoice", "later", "cash", "gift-card", "transfer", "coin"],
      variant: ["plain", "outline", "mono"],
      size: ["sm", "md", "lg"],
    },
  },
  accessibility:
    "With a label a mark is an image with that name. Without one it is decoration, hidden from screen readers, so write the name beside it. In PaymentMarks every mark needs its label: the row is a list, and the number at its end names those that aren't drawn.",
  variables: [
    {
      name: "--glowyx-payment-mark-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.25)",
      description: "The corner of a mark.",
    },
  ],
} as const satisfies Item;
