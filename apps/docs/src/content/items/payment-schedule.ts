import type { PaymentScheduleOwnProps, PaymentScheduleTeaserOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const currency: PropRow = {
  type: "string",
  description: 'The currency of the amounts, such as "EUR". Without it, that of the MoneyProvider.',
};
const locale: PropRow = {
  type: "Intl.LocalesArgument",
  description: "The language of amounts and days. Without it, that of the MoneyProvider.",
};

const schedule: PropDocs<PaymentScheduleOwnProps> = {
  payments: {
    type: "ScheduledPayment[]",
    description:
      'The payments in their order: at (a day such as "2027-01-31"), amount, label and status ("paid", "due", "late" or "upcoming").',
  },
  total: {
    type: "number | string",
    description:
      "What the payments come to, fees included. With parts it is split to the cent, with payments it is written below them.",
  },
  parts: { type: "number", description: "In how many equal payments total is split." },
  start: {
    type: "string",
    default: "today",
    description: 'The day of the first of the parts, such as "2027-01-31".',
  },
  every: {
    type: '"week" | "month" | { days: number }',
    default: '"month"',
    description: "How far apart the parts are.",
  },
  fees: {
    type: "number | string",
    description:
      "How much of the total is fees. The total stands below the payments then, with the fees beside it. 0 says that there are none.",
  },
  orientation: {
    type: '"auto" | "horizontal" | "vertical"',
    default: '"auto"',
    description:
      "Payments beside each other or below each other. auto puts up to six beside each other where there is room; horizontal does it with any number and in any room.",
  },
  variant: {
    type: '"line" | "table"',
    default: '"line"',
    description: "Marks along a line, or a table. More than twelve payments are always a table.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 13 or 14px." },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it, what depends on today comes once the page is hydrated, into a place that is kept free for it.",
  },
  timeZone: {
    type: "string",
    default: "the reader's",
    description: "Where it is today, for a shop that counts by its own days.",
  },
  labels: {
    type: "Partial<PaymentScheduleLabels>",
    description:
      "The words: list, paid, due, late, upcoming, total, fees, noFees, single, payment, day, amount and status.",
  },
  currency,
  locale,
};

const teaser: PropDocs<PaymentScheduleTeaserOwnProps> = {
  amount: { type: "number | string", description: "The price, without the fees. Required." },
  parts: {
    type: "number",
    description: "In how many payments price and fees are split. Required.",
  },
  fees: {
    type: "number | string",
    description:
      "What is paid on top of the price. Required, also when it is 0. With fees, the whole cost stands in the line.",
  },
  each: {
    type: "string",
    default: '"month"',
    description: "The time between two payments, in one word.",
  },
  provider: {
    type: "ReactNode",
    description: "Who lends the money, in the popover.",
  },
  children: {
    type: "ReactNode",
    description:
      "The terms, in the popover: what a late payment costs, and a link to the contract.",
  },
  labels: {
    type: "Partial<PaymentScheduleTeaserLabels>",
    description: "The words: payments, whole, open, title, price, fees, noFees, total and rhythm.",
  },
  currency,
  locale,
};

export default {
  kind: "component",
  id: "payment-schedule",
  title: "Payment Schedule",
  description: "Shows what is due when: instalments, a deposit and the rest, or coming renewals.",
  category: "commerce",
  keywords: ["instalments", "installments", "pay in 3", "payment plan", "deposit", "renewals"],
  imports: ["PaymentSchedule"],
  usage: '<PaymentSchedule currency="EUR" total="100.00" parts={3} start="2027-01-31" fees={0} />',
  examples: [
    "payment-schedule-basic",
    "payment-schedule-deposit",
    "payment-schedule-teaser",
    "payment-schedule-renewals",
  ],
  exampleTitles: {
    "payment-schedule-deposit": "A deposit and the rest",
    "payment-schedule-teaser": "Beside a product's price",
    "payment-schedule-renewals": "Coming renewals",
  },
  notes: [
    {
      id: "cents",
      title: "Parts that aren't equal",
      text: 'A hundred in three is 33.34, 33.33 and 33.33. The schedule shows each part as it is, and the teaser says "first €33.34, then 2 × €33.33" where "3 × €33.33" would be a cent short. If your server or your provider splits otherwise, hand its amounts over as `payments`.',
    },
    {
      id: "days",
      title: "The ends of months",
      text: "Each day is counted from the first one. From 31 January the next is 28 February, and the one after that 31 March.",
    },
    {
      id: "status",
      title: "Paid is yours to say",
      text: "A payment without a `status` that is still to come says so by itself, and today's is due. One of a past day says nothing, since the calendar doesn't know whether the money arrived.",
      code: '<PaymentSchedule\n  currency="EUR"\n  payments={[\n    { at: "2027-01-02", amount: "50.00", label: "Deposit", status: "paid" },\n    { at: "2027-03-01", amount: "200.00", label: "The rest" },\n  ]}\n/>',
    },
    {
      id: "fees",
      title: "What it costs in all",
      text: "The teaser asks for `fees` even when they are 0. When they aren't, the whole cost stands beside the payments in the same size, as many countries ask for. It reckons no interest and never writes a yearly rate: where you have to state one, put it into the children.",
    },
  ],
  props: [
    {
      component: "PaymentSchedule",
      rows: { ...schedule, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PaymentScheduleTeaser",
      rows: { ...teaser, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  size: {
    limit: 4000,
    why: "It holds the schedule as a line and as a table, and the teaser with its popover.",
  },
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      variant: ["line", "table"],
      size: ["sm", "md"],
      state: ["all to come", "partly paid", "one late"],
    },
    except: [
      {
        when: { variant: ["table"], orientation: ["horizontal"] },
        why: "The rows of a table always stand below each other.",
      },
    ],
  },
  keyboard: [
    {
      keys: 'Enter or Space on "How it works"',
      action: "Opens what stands behind the teaser. Escape closes it and gives the focus back.",
    },
  ],
  accessibility:
    'An ordered list called "Payments", or a table with heads. Each entry is read as its day, its amount and its status: "2 Mar 2027, €33.33, Upcoming". The marks and the line are decoration, and each status is a word too. The teaser is text with a button whose popover has a title, so it opens by touch and by keyboard and not only under a mouse.',
  variables: [
    {
      name: "--glowyx-payment-schedule-fill",
      type: "color",
      default: "var(--primary)",
      description: "The circle of a payment that was made, and the edge of the next one's.",
      part: "payment-schedule-mark",
    },
  ],
} as const satisfies Item;
