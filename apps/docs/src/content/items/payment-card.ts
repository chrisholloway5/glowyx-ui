import type { PaymentCardNumberOwnProps, PaymentCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const number: PropDocs<PaymentCardNumberOwnProps> = {
  last4: {
    type: "string",
    description: "Required. The last four digits. Of more only the last four are drawn.",
  },
  numberLength: {
    type: "number",
    default: "16",
    description: "How many digits the number has.",
  },
  grouping: {
    type: "string",
    description:
      'How they are grouped, such as "4-4-4-4". Default: as cards of that length have them, 4-6-5 for fifteen.',
  },
  short: {
    type: "boolean",
    default: "false",
    description: "Four dots and the last four digits alone, for a line of text.",
  },
  label: {
    type: "string",
    default: '"ending in 4242"',
    description: "What it says to screen readers.",
  },
};

const card: PropDocs<PaymentCardOwnProps> = {
  last4: {
    type: "string",
    description:
      "Required. The last four digits, and never more. Of a longer number the last four are drawn, and development warns.",
  },
  name: { type: "string", description: "Who it belongs to." },
  expires: {
    type: "string | { month: number; year: number }",
    description: 'The month it is good to, with its last day: "2027-04".',
  },
  issuer: { type: "string", description: "The bank, or your own name for the card." },
  label: {
    type: "string",
    default: '"Card"',
    description: 'What kind of card it is, for screen readers, such as "Debit card".',
  },
  mark: { type: "ReactNode", description: "Stands in the corner, normally a PaymentMark." },
  variant: {
    type: '"surface" | "primary" | "gradient" | "dark" | "outline"',
    default: '"surface"',
    description: "The ground. dark is dark in both modes.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "200, 300 or 380px on its long side, and never wider than its place. What is on it grows with it.",
  },
  orientation: {
    type: '"landscape" | "portrait"',
    default: '"landscape"',
    description: "In portrait only the last four digits have dots before them.",
  },
  side: {
    type: '"front" | "back"',
    description: "Which side shows, when you hold that yourself.",
  },
  defaultSide: {
    type: '"front" | "back"',
    default: '"front"',
    description: "Which side shows at first.",
  },
  onSideChange: {
    type: '(side: "front" | "back") => void',
    description:
      "Puts a button over the card that turns it, and runs with the side that shows then.",
  },
  backText: {
    type: "string",
    description:
      "A word for the back, such as where to call. Never a code. Screen readers say it when the card has turned.",
  },
  status: {
    type: '"active" | "expired" | "frozen" | "loading"',
    default: '"active"',
    description: "Past its month an active card is expired by itself.",
  },
  numberLength: number.numberLength,
  grouping: number.grouping,
  background: {
    type: "ReactNode",
    description: "Lies behind the words, such as Aurora. A veil over it keeps them readable.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, to know there already whether the card has expired.",
  },
  labels: {
    type: "Partial<PaymentCardLabels>",
    description:
      "The words, for another language: describe, expires, expired, frozen, loading, showBack and showFront.",
  },
};

export default {
  kind: "component",
  id: "payment-card",
  title: "Payment Card",
  description: "Draws a saved bank card: name, last four digits and date. It takes no data.",
  category: "commerce",
  keywords: ["credit card", "debit card", "bank card", "wallet", "saved card", "checkout"],
  imports: ["PaymentCard"],
  usage: `<PaymentCard
  label="Debit card"
  issuer="Fjord Bank"
  last4="4242"
  name="Mara Klein"
  expires="2029-04"
/>`,
  examples: [
    "payment-card-basic",
    "payment-card-turns",
    "payment-card-wallet",
    "payment-card-states",
    "payment-card-moving-light",
  ],
  exampleTitles: {
    "payment-card-basic": "A saved card",
    "payment-card-turns": "Front and back",
    "payment-card-wallet": "Three cards, one behind another",
    "payment-card-states": "Expired, frozen and loading",
    "payment-card-moving-light": "With Aurora behind the words",
  },
  notes: [
    {
      id: "no-numbers",
      title: "Never the whole number",
      text: "This shows a card and is no form: there is no prop for a number or a security code. Should a longer number get into `last4`, only its last four digits are drawn. But whatever a page is given can be read in it, so cut the number on your server, or keep only the four digits that your payment provider gives you.",
    },
    {
      id: "expiry",
      title: "When it expires",
      text: "A card is good to the last day of its month where the visitor is. A server doesn't know that day, so an old card is marked once the page is awake; pass `now` to mark it in the server's HTML too.",
    },
    {
      id: "size",
      title: "Another width",
      text: "The words are measured by the card, so it can have any width from about 160 to 420px. A class sets it, and the height follows.",
      code: '<PaymentCard className="w-full max-w-105" last4="4242" />',
    },
  ],
  props: [
    { component: "PaymentCard", rows: card, inherits: renderNote("div") },
    { component: "PaymentCardNumber", rows: number, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      variant: ["surface", "primary", "gradient", "dark", "outline"],
      size: ["sm", "md", "lg"],
      orientation: ["landscape", "portrait"],
      state: ["active", "expired", "frozen", "loading", "back"],
    },
  },
  keyboard: [{ keys: "Enter / Space", action: "Turns the card, when it has onSideChange." }],
  accessibility:
    'One image to a screen reader, with a name that says it all: "Debit card, Fjord Bank, ending in 4242, Mara Klein, expires 04/2029". Its parts are hidden, or people would hear every dot. A long name ends in dots on the card and is whole in that name. A card that turns has a button over it with the same name, and "Show the back" as its description, and what is on the back is said once it shows. With the colours of the library the words have a contrast of 4.5:1 or more on every ground. Digits run from left to right in every language.',
  motion:
    "A card with `onSideChange` turns in 400 ms. With reduced motion one side fades into the other.",
  size: {
    limit: 4000,
    why: "Two sides, five grounds and the rules for numbers and dates, drawn without a picture.",
  },
  variables: [
    {
      name: "--glowyx-payment-card-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the card. Never more than 6% of its longer side.",
      part: ["payment-card-front", "payment-card-back"],
    },
    {
      name: "--glowyx-payment-card-width",
      default: "18.75rem",
      description:
        "The longer side. The other one follows, and so does what is written on the card.",
    },
  ],
} as const satisfies Item;
