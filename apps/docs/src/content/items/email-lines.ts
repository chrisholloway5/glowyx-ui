import type { EmailFactsOwnProps, EmailLinesOwnProps, EmailTotalsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs, PropRow } from "../types.ts";

const currency: PropRow = {
  type: "string",
  description: 'Required. An ISO 4217 code such as "EUR".',
};
const locale: PropRow = {
  type: "Intl.LocalesArgument",
  description:
    "The language of the prices. Default: that of the server, so give the one of the mail.",
};

const lines: PropDocs<EmailLinesOwnProps> = {
  items: {
    type: "readonly EmailLine[]",
    description:
      "Required. What was bought, each as { name, detail, image, quantity, total, href }. total is what all of that line cost.",
  },
  currency,
  locale,
  limit: {
    type: "number",
    default: "10",
    description: "How many are shown. The others are counted. One more is shown too.",
  },
  moreHref: {
    type: "string",
    description: "Where all of them are, such as the page of the order.",
  },
  space: {
    type: "number",
    default: "0",
    description: "The space below them, in px. By default the sums follow.",
  },
  labels: {
    type: "Partial<EmailLinesLabels>",
    description: "The words: item, quantity, total, count and more, for another language.",
  },
};

const totals: PropDocs<EmailTotalsOwnProps> = {
  rows: {
    type: "readonly EmailTotal[]",
    description:
      "Required. The sums, each as { label, amount, strong }, or with text in place of an amount, such as Free.",
  },
  currency,
  locale,
  space: { type: "number", default: "16", description: "The space below them, in px." },
};

const facts: PropDocs<EmailFactsOwnProps> = {
  facts: {
    type: "readonly { label: string; value: ReactNode }[]",
    description: "Required. The facts, in the order in which they are read.",
  },
  columns: {
    type: "1 | 2",
    default: "1",
    description:
      "One: a row for each, the label in front. Two: the label above, and two beside each other where there is room.",
  },
  width: {
    type: "number",
    default: "542",
    description: "How much room there is for two, in px, as for Email Columns.",
  },
  space: { type: "number", default: "16", description: "The space below them, in px." },
};

export default {
  kind: "component",
  id: "email-lines",
  title: "Email Lines",
  description: "What was bought with picture, number and price, and the sums beneath, in a mail.",
  category: "commerce",
  keywords: [
    "order confirmation",
    "receipt email",
    "email table",
    "order summary",
    "invoice email",
  ],
  needs: ["email-frame"],
  imports: ["EmailLines", "EmailSection", "EmailTotals"],
  usage:
    '<EmailSection>\n  <EmailLines\n    currency="EUR"\n    locale="en-IE"\n    items={[{ name: "Linen shirt", detail: "Size M", quantity: 2, total: "88.00" }]}\n  />\n  <EmailTotals currency="EUR" locale="en-IE" rows={[{ label: "Total", amount: "88.00", strong: true }]} />\n</EmailSection>',
  examples: ["email-lines-basic", "email-lines-facts", "email-lines-long"],
  exampleTitles: {
    "email-lines-basic": "An order",
    "email-lines-facts": "Number, day and address",
    "email-lines-long": "A long order, without pictures",
  },
  notes: [
    {
      id: "sums",
      title: "Sums come from your shop",
      text: "`EmailTotals` writes the amounts you give it and adds nothing up, so the mail says what was paid. Amounts are numbers or, better, text such as `88.00`, as in the other pieces for money.",
    },
    {
      id: "pictures",
      title: "While pictures are blocked",
      text: "Many programs show no picture until people allow it. The name stands beside each, and the place of the picture stays as large as it is. When no item has a picture, there is no column for them.",
    },
  ],
  props: [
    { component: "EmailLines", rows: lines, inherits: emailPartNote("table") },
    { component: "EmailTotals", rows: totals, inherits: emailPartNote("table") },
    { component: "EmailFacts", rows: facts, inherits: emailPartNote("div") },
  ],
  variants: {
    axes: {
      image: ["yes", "no"],
      facts: ["one column", "two columns"],
    },
  },
  accessibility:
    "A real table: screen readers name the column of each cell, from headings that aren't drawn. Each sum and each fact in one column has its label as the heading of its row. A picture says nothing of its own, since the name stands beside it.",
} as const satisfies Item;
