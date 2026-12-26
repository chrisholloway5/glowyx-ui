import type { BalanceCardFigure, BalanceCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const card: PropDocs<BalanceCardOwnProps> = {
  name: { type: "string", required: true, description: "What the account is called." },
  kind: {
    type: "string",
    description: "What sort of account it is, such as “Current account”.",
  },
  balance: {
    type: "number | string | null",
    required: true,
    description:
      "What is in it, with a point in every language. A text stays exact. null where nobody can say.",
  },
  available: {
    type: "number | string | null",
    description: "What can be spent of it. It shows only where it isn't the same as the balance.",
  },
  pending: {
    type: "number | string | null",
    description: "What is on its way in, or out with a minus.",
  },
  figures: {
    type: "readonly BalanceCardFigure[]",
    description: "More figures beside these. They are covered as well.",
  },
  currency: {
    type: "string",
    description: "An ISO 4217 code such as “EUR”. Default: the MoneyProvider's.",
  },
  number: {
    type: "string",
    description: "The account number. Its last four digits show.",
  },
  fullNumber: {
    type: "boolean",
    default: "false",
    description:
      "Shows the whole number, with a button that copies it, while the figures aren't covered. An IBAN is written by fours and copied without spaces, any other number stays as you give it.",
  },
  updatedAt: {
    type: "string | number | Date",
    description: "When the figures were right. A text needs its zone.",
  },
  staleAfter: {
    type: "number",
    default: "86400000",
    description: "After how many milliseconds the figures may be out of date.",
  },
  chart: {
    type: "ReactNode",
    description:
      "A small chart of 40, 48 or 64px. While the figures are covered a line stands in its place, since a chart tells them too.",
  },
  covered: {
    type: "boolean",
    description: "Whether the figures are covered, when you hold that yourself.",
  },
  defaultCovered: {
    type: "boolean",
    default: "false",
    description: "Whether they are covered at first.",
  },
  onCoveredChange: {
    type: "(covered: boolean) => void",
    description:
      "Runs when the button is pressed. With covered and without this the card has no button.",
  },
  storageKey: {
    type: "string",
    description:
      "Keeps under this name in the visitor's browser whether the figures are covered. All cards with the same name cover them together.",
  },
  href: { type: "string", description: "Makes the whole card a link to the account." },
  linkRender: { type: "ReactElement", description: "Your router's link instead of href." },
  variant: {
    type: '"surface" | "primary"',
    default: '"surface"',
    description: "A card as the others, or one in the main colour.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "A balance of 24, 30 or 36px. In a narrow card a long one is smaller.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the name as a heading.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the figures. Default: the MoneyProvider's, or the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says already how old the figures are.",
  },
  labels: {
    type: "Partial<BalanceCardLabels>",
    description:
      "The words, for another language: balance, available, pending, overdrawn, unknown, cover, covered, updated, stale, number and copyNumber are text, and numberEnd is a function that gets the last four digits.",
  },
  children: {
    type: "ReactNode",
    description:
      "What stands below, normally BalanceCardActions: a row for buttons, with all that a div takes.",
  },
};

const figure: PropDocs<BalanceCardFigure> = {
  label: { type: "string", required: true, description: "What it is, such as “This month”." },
  amount: {
    type: "number | string",
    required: true,
    description: 'How much, with a point in every language: 120 or "120.00".',
  },
  signed: {
    type: "boolean",
    default: "false",
    description: "Writes a plus as well as a minus.",
  },
};

export default {
  kind: "component",
  id: "balance-card",
  title: "Balance Card",
  description: "An account with its balance and what can be spent, and a button that covers both.",
  category: "commerce",
  keywords: [
    "account",
    "bank",
    "balance",
    "wallet",
    "overdraft",
    "hide amounts",
    "privacy",
    "iban",
  ],
  imports: ["BalanceCard", "BalanceCardActions", "Button"],
  usage:
    '<BalanceCard\n  name="Everyday"\n  kind="Current account"\n  balance="1240.50"\n  available="1190.50"\n  currency="EUR"\n>\n  <BalanceCardActions>\n    <Button size="sm">Send</Button>\n  </BalanceCardActions>\n</BalanceCard>',
  examples: [
    "balance-card-basic",
    "balance-card-covered",
    "balance-card-number",
    "balance-card-overdrawn",
  ],
  exampleTitles: {
    "balance-card-basic": "Two accounts that open",
    "balance-card-covered": "One button for all, with a chart",
    "balance-card-number": "The whole number, to copy",
    "balance-card-overdrawn": "Overdrawn, out of date, and not known",
  },
  notes: [
    {
      id: "covered",
      title: "What covered means",
      text: "The figures aren't blurred. They are taken out of the page, and so are the word “Overdrawn”, the chart and all of the account number but its end. What stands in their place is the same for five euros and for five million. It keeps them from people who look at the screen. It is no lock: your page has them still, and one press brings them back.",
    },
    {
      id: "kept",
      title: "Kept for the next visit",
      text: "With `storageKey` the visitor's browser remembers the choice, and every card with the same name follows. A server can't know what was chosen, so its HTML has the figures covered, and they appear once the page is awake. That way they never flash up in front of somebody who has covered them.",
    },
    {
      id: "available",
      title: "Balance and available",
      text: "Money that is reserved is still in the balance and can't be spent, and an agreed overdraft can be spent and isn't in it. So `available` has its own word and its own figure, and shows only where the two differ. The card reckons nothing: pass both as your bank gives them.",
    },
    {
      id: "age",
      title: "How old it is",
      text: "Pass `updatedAt` wherever the figures don't come straight from the account. After `staleAfter`, a day without it, a clock and heavier letters mark the time, and screen readers hear that the figures may be out of date.",
    },
  ],
  props: [
    {
      component: "BalanceCard",
      rows: card,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any article attribute. More on render in",
      },
    },
    { component: "BalanceCardFigure", rows: figure },
  ],
  variants: {
    axes: {
      variant: ["surface", "primary"],
      size: ["sm", "md", "lg"],
      state: ["default", "covered", "overdrawn", "out of date"],
    },
  },
  accessibility:
    "An article with the name of the account, which is a heading. The figures are a description list, so each is read with its word: “Balance, €1,240.50”. A covered one says “hidden”. The button is a toggle named “Hide amounts”. An overdraft has a word beside its minus, which many screen readers leave out, and the end of the account number is read with what it is. Where the card is a link, its name is the account's, and the buttons stay buttons of their own.",
  motion: "Nothing moves. As a link the card glows softly under the pointer.",
} as const satisfies Item;
