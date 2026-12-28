import type {
  TransactionItem,
  TransactionListDayOwnProps,
  TransactionListLabels,
  TransactionListOwnProps,
  TransactionListSkeletonOwnProps,
  TransactionOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<TransactionListOwnProps> = {
  items: {
    type: "readonly TransactionItem[]",
    description:
      "The payments, in any order: the newest stands first, and what is pending on top of its day.",
  },
  currency: {
    type: "string",
    description: "The account's currency, such as \"EUR\". Default: the MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the amounts and the days. Default: the MoneyProvider's, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description:
      "Whose days they are, such as \"Europe/Berlin\". Default: the DateSettingsProvider's, else the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it the server's HTML has dates, and Today follows in the browser.",
  },
  group: {
    type: '"day" | "month" | "none"',
    default: '"day"',
    description: "What stands under one heading. Without days each row has its own.",
  },
  groupTotal: {
    type: '"none" | "sum" | "balance"',
    default: '"none"',
    description:
      "What the heading says at its end: what the day moved, or what was left after it. A day with two currencies says nothing, nor does the sum of the oldest one while hasMore.",
  },
  showTime: {
    type: "boolean",
    default: "false",
    description: "Writes the time of day in each row.",
  },
  variant: {
    type: '"plain" | "card"',
    default: '"plain"',
    description: "Lines between the rows, or a card for each day.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 44 or 56px." },
  currencyDisplay: {
    type: '"symbol" | "narrowSymbol" | "code" | "name"',
    default: '"symbol"',
    description: '"code" writes "EUR 4.80", where a "$" could be one of several.',
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the days, one below the heading of the page's part.",
  },
  sticky: {
    type: "boolean",
    default: "true",
    description: "Keeps the day at the top of what scrolls until the next one comes.",
  },
  onItemClick: {
    type: "(item, event) => void",
    description:
      "Makes each row a button, or runs before its link: open a panel with the whole payment.",
  },
  selectedValue: { type: "string | null", description: "The id of the row whose panel is open." },
  renderLink: {
    type: "({ href }) => ReactElement",
    description: "Draws the links with your router's own.",
  },
  onLoadMore: {
    type: "({ signal }) => Promise<unknown>",
    description: "Fetches older payments and puts them into items. It draws a Load More.",
  },
  hasMore: { type: "boolean", default: "false", description: "Whether there are older ones." },
  total: { type: "number", description: 'How many there are in all, for "40 of 312".' },
  resetKey: {
    type: "string | number",
    description: "A new value, such as the filter, forgets a request that is under way.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The first ones are on their way: without a row it shows grey ones.",
  },
  empty: {
    type: "ReactNode",
    description: "What an empty list shows, such as an EmptyState. Default labels.empty.",
  },
  label: {
    type: "string",
    default: '"Payments"',
    description: "What it is, for screen readers.",
  },
  labels: {
    type: "Partial<TransactionListLabels>",
    description: "The words, for another language. They are listed below.",
  },
  children: {
    type: "ReactNode",
    description: "In place of items: TransactionListDays with Transactions in them.",
  },
};

const item: PropDocs<TransactionItem> = {
  id: { type: "string", description: "Its own name in your data, for selectedValue." },
  at: {
    type: "string | number | Date",
    description:
      'The moment it was made, "2026-12-24T14:05:00Z", or only its day, "2026-12-24", as many banks have it.',
  },
  amount: {
    type: "number | string",
    description:
      "What it moved, in the account's currency. Less than 0 is money out. A text stays exact.",
  },
  currency: { type: "string", description: "When it isn't the list's." },
  name: { type: "string", description: "From whom or to whom, as the bank has it." },
  detail: {
    type: "ReactNode",
    description: "How or for what, or a link to the payment that was returned.",
  },
  status: {
    type: '"done" | "pending" | "declined" | "returned"',
    default: '"done"',
    description:
      "How far it has come. Pending and declined ones count in no sum. A returned one does: it is the money that came back.",
  },
  original: {
    type: "{ amount, currency }",
    description: "What it cost in another currency. Nothing is converted.",
  },
  balance: {
    type: "number | string",
    description: 'What was on the account after it, for groupTotal="balance".',
  },
  icon: { type: "ReactNode", description: "An icon in place of the initials." },
  image: {
    type: "ReactNode",
    description: "The address of a picture, or a picture of your own, in place of the initials.",
  },
  href: {
    type: "string",
    description: "Where it is shown in full. The whole row leads there.",
  },
};

const transaction: PropDocs<TransactionOwnProps> = {
  amount: item.amount,
  currency: item.currency,
  name: item.name,
  detail: item.detail,
  at: {
    type: "string | number | Date",
    description:
      "The moment it was made, or its day. It shows with the list's showTime, and without days.",
  },
  status: item.status,
  original: item.original,
  icon: item.icon,
  image: item.image,
  href: item.href,
  onClick: {
    type: "(event) => void",
    description: "Makes the row a button. With href, runs before the link.",
  },
  selected: {
    type: "boolean",
    default: "false",
    description: "Marks the row whose panel is open.",
  },
  children: {
    type: "ReactNode",
    description: "What can be done with it, such as a menu, at the end of the row.",
  },
};

const day: PropDocs<TransactionListDayOwnProps> = {
  date: {
    type: "string | null",
    description: 'The day, "2026-12-24", or a whole month, "2026-12". null for none that is known.',
  },
  total: { type: "ReactNode", description: "What stands at the end of the heading." },
};

const skeleton: PropDocs<TransactionListSkeletonOwnProps> = {
  rows: { type: "number", default: "5", description: "How many grey rows it has." },
  variant: { type: '"plain" | "card"', default: '"plain"', description: "As in the list." },
  size: { type: '"sm" | "md"', default: '"md"', description: "As in the list." },
  label: { type: "string", default: '"Loading"', description: "What a screen reader hears." },
};

const labels: PropDocs<
  Omit<TransactionListLabels, "load" | "loading" | "retry" | "error" | "end" | "count" | "added">
> = {
  moneyIn: {
    type: "(amount) => string",
    description:
      'Money that came in, for screen readers: many of them pass over a plus. Default "plus €4.80".',
  },
  moneyOut: {
    type: "(amount) => string",
    description: 'Money that went out. Default "minus €4.80".',
  },
  original: {
    type: "(amount) => string",
    description: 'What it cost in the other currency. Default "originally US$5.20".',
  },
  pending: { type: "string", description: 'Default "Pending".' },
  declined: { type: "string", description: 'Default "Declined".' },
  returned: { type: "string", description: 'Default "Returned".' },
  row: {
    type: "({ name, detail, date, amount, original, status }) => string",
    description:
      "The name of a row that can be pressed. Begin with the name, which is what people see. Default: all of it, with commas.",
  },
  sumShort: {
    type: "(amount, pending) => string",
    description: 'What is seen of a sum. Default "−€24.80", or "−€24.80 without pending".',
  },
  sum: {
    type: "(amount, pending) => string",
    description: 'What a screen reader reads for it. Default "Total minus €24.80".',
  },
  balance: {
    type: "(amount) => string",
    description: 'What was left. Default "Balance €1,204.50".',
  },
  noDate: {
    type: "string",
    description: 'Over those whose moment can\'t be read. Default "No date".',
  },
  empty: { type: "string", description: 'Without an entry. Default "No payments yet".' },
};

export default {
  kind: "component",
  id: "transaction-list",
  title: "Transaction List",
  description: "Money in and out by day: from whom, how much, and whether it has gone through.",
  category: "commerce",
  keywords: [
    "payments",
    "bank statement",
    "account activity",
    "wallet",
    "ledger",
    "payment history",
    "expenses",
  ],
  imports: ["TransactionList"],
  usage:
    '<TransactionList\n  currency="EUR"\n  timeZone="Europe/Dublin"\n  items={[\n    {\n      id: "p2",\n      at: "2026-12-24T09:12:00Z",\n      amount: "-4.80",\n      name: "Corner bakery",\n      detail: "Card payment",\n      status: "pending",\n    },\n    { id: "p1", at: "2026-12-23T08:00:00Z", amount: "2480.00", name: "Quarry Lane Studio" },\n  ]}\n/>',
  examples: [
    "transaction-list-basic",
    "transaction-list-with-a-panel",
    "transaction-list-abroad",
    "transaction-list-balance",
  ],
  exampleTitles: {
    "transaction-list-basic": "Some days of an account",
    "transaction-list-with-a-panel": "One payment in a drawer",
    "transaction-list-abroad": "In another currency",
    "transaction-list-balance": "What was left each month",
  },
  notes: [
    {
      id: "amounts",
      title: "Amounts to the cent",
      text: 'Pass amounts as texts, `"-4.80"`, when your server has them so: a text stays exact. The sums run in whole cents. `fromMinor(-480, "EUR")` makes an amount out of a payment provider\'s cents, and knows that yen have none.',
    },
    {
      id: "sums",
      title: "What counts in a sum",
      text: "What is pending or declined has moved no money, so it isn't in the sum, and the heading says when some are pending. A day with two currencies has no sum, and neither has the oldest day while `hasMore`: a part of it may not be there yet. A balance is that of the latest payment, and stays away when that one has none.",
    },
    {
      id: "days",
      title: "Whose day it was",
      text: "A payment at half past eleven in the evening in New York is one of the next day in London. Pass the account's `timeZone`, so that the list, the statement and the email have the same day. A plain day such as `2026-12-24` stays as it is, and what is on it keeps your order: the latest first. A list that runs from old to new is turned round.",
    },
    {
      id: "returned",
      title: "Declined and returned",
      text: "A payment that didn't go through is `declined`: its amount is struck out. Money that came back later is an entry of its own with `returned`. Say in its `detail` which payment it belongs to, or link to it.",
    },
    {
      id: "ground",
      title: "On a card",
      text: "The days stick to the top and hide what passes under them, in the page's colour. On another surface set `--glowyx-transaction-list-ground` to its colour: in a Section that is `var(--glowyx-section-ground)`.",
      code: '<Card className="[--glowyx-transaction-list-ground:var(--card)]">\n  <TransactionList items={items} />\n</Card>',
    },
    {
      id: "by-hand",
      title: "Rows with a menu",
      text: "With `children` you place the days and rows yourself, and each `Transaction` takes buttons of its own.",
      code: '<TransactionList currency="EUR">\n  <TransactionListDay date="2026-12-24">\n    <Transaction name="Corner bakery" amount="-4.80">\n      <Button size="sm" variant="ghost">Split</Button>\n    </Transaction>\n  </TransactionListDay>\n</TransactionList>',
    },
  ],
  props: [
    { component: "TransactionList", rows: props },
    { component: "TransactionItem", rows: item },
    { component: "TransactionListDay", rows: day, inherits: partsNote },
    { component: "Transaction", rows: transaction, inherits: partsNote },
    { component: "TransactionListSkeleton", rows: skeleton },
    { component: "TransactionListLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["plain", "card"],
      size: ["md", "sm"],
      groupTotal: ["none", "sum", "balance"],
      status: ["done", "pending", "declined", "returned"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves from row to row, when they lead somewhere." },
    { keys: "Enter", action: "Opens the row. Space does too when it is a button." },
  ],
  accessibility:
    "Each day is a heading with a list after it, so that days can be jumped between. A plus and a minus are read as words, as many screen readers pass over the signs. A row that can be pressed has all of it in its name, “Corner bakery, Card payment, minus €4.80, Pending”, and it is said once. A state is an icon and a word, and money in has a plus beside its colour. After Load more a keyboard goes on at the first new row.",
  size: {
    limit: 4300,
    why: "It has four parts: the list with its sums and Load more, a day, a row that is a link or a button, and grey rows.",
  },
  motion: "Rows light up under the pointer for 150 ms. With reduced motion they change at once.",
  variables: [
    {
      name: "--glowyx-transaction-list-in",
      type: "color",
      default: "var(--success)",
      description: "The amount of money that came in.",
      part: "transaction-amount",
    },
    {
      name: "--glowyx-transaction-list-ground",
      type: "color",
      default: "var(--background)",
      description: "The surface it stands on, behind the days that stick to the top.",
      part: "day-heading",
    },
  ],
} as const satisfies Item;
