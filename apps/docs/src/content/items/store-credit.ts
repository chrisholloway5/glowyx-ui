import type {
  StoreCreditCodeOwnProps,
  StoreCreditOwnProps,
  StoreCreditSourceOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<StoreCreditOwnProps> = {
  due: {
    type: "number | string",
    description: "What there is to pay before any credit, with tax and delivery. Required.",
  },
  sources: {
    type: "StoreCreditBalance[]",
    default: "[]",
    description:
      'What the customer has: id, label, kind ("credit", "gift-card" or "points"), balance, and if you like points, expires (a day such as "2027-05-03"), last4, currency and removable.',
  },
  value: {
    type: "Record<string, string>",
    description: 'What is used of each source, by its id: { card: "37.90" }, when you keep it.',
  },
  defaultValue: {
    type: "Record<string, string>",
    default: "{}",
    description: "What is used at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: Record<string, string>) => void",
    description:
      "Called with what is used of each ticked source: after a choice, and once when due or sources change it.",
  },
  partial: {
    type: "boolean",
    default: "false",
    description: "Lets people use only a part of each. A ticked one has a field for the amount.",
  },
  onRemove: {
    type: "(id: string) => void",
    description:
      "Called for a press on the cross of a source that is removable. Take it out of sources.",
  },
  status: {
    type: '"ready" | "loading" | "error"',
    default: '"ready"',
    description: "Whether the sources are here yet. The value stays as it is until they are.",
  },
  onRetry: {
    type: "() => void",
    description: "Asks for the sources again. With it an error has a button.",
  },
  label: { type: "ReactNode", default: '"Use credit"', description: "The title above it." },
  variant: {
    type: '"cards" | "rows"',
    default: '"cards"',
    description: "Frames of their own, or rows in one.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room inside, and the text." },
  name: {
    type: "string",
    description:
      'The name in the form\'s data. With "credit" the form has credit[card] with the amount, for each source in use.',
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it, a source that has run out says so once the page is hydrated.",
  },
  timeZone: {
    type: "string",
    default: "the reader's",
    description: "Where it is today, for a shop that counts by its own days.",
  },
  labels: {
    type: "Partial<StoreCreditLabels>",
    description:
      "The words: ending, points, until, stays, usedUp, spare, empty, expired, foreign, amount, most, remove, left, covered, loading, failed and retry.",
  },
  currency: {
    type: "string",
    description: 'The currency of the order, such as "EUR". Without it, that of the MoneyProvider.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of amounts and days. Without it, that of the MoneyProvider.",
  },
  children: {
    type: "ReactNode",
    description:
      "A StoreCreditCode, and each StoreCreditSource that you place yourself. All other sources stand above them.",
  },
};

const source: PropDocs<StoreCreditSourceOwnProps> = {
  value: {
    type: "string",
    description: "The id of the source. One that sources doesn't have draws nothing. Required.",
  },
  partial: {
    type: "boolean",
    description: "Lets people use only a part of it. Without it, what StoreCredit says.",
  },
};

const code: PropDocs<StoreCreditCodeOwnProps> = {
  onAdd: {
    type: "(code: string, pin: string) => StoreCreditAnswer | Promise<StoreCreditAnswer>",
    description:
      'Checks a code and adds the card to sources. Answer nothing when it is there, or { error: "This card is empty" }. An empty text says that the code isn\'t known, a rejected promise that it could not be checked. Required.',
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onAdd threw. Without this handler it goes to the console.",
  },
  withPin: { type: "boolean", default: "false", description: "Asks for the card's PIN too." },
  defaultCode: {
    type: "string",
    description:
      "A code to begin with, from the link in an email. The field is open then, and nothing is sent.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Shows the field from the start. Else a quiet button opens it.",
  },
  error: {
    type: "ReactNode",
    description: "What is wrong with the code in the field, when you keep it yourself.",
  },
  normalize: {
    type: "(text: string) => string",
    description: "Tidies a code before it is sent. By default spaces and dashes go.",
  },
  labels: {
    type: "Partial<StoreCreditCodeLabels>",
    description: "The words: open, code, pin, add, empty, emptyPin, unknown, failed and added.",
  },
};

export default {
  kind: "component",
  id: "store-credit",
  title: "Store Credit",
  description: "Pays a part with a gift card, credit or points, and says what is left to pay.",
  category: "commerce",
  keywords: ["gift card", "loyalty points", "wallet balance", "redeem", "split payment"],
  imports: ["StoreCredit"],
  usage:
    '<StoreCredit\n  currency="EUR"\n  due="62.40"\n  sources={[{ id: "card", label: "Gift card", kind: "gift-card", balance: "50.00", last4: "4242" }]}\n/>',
  examples: [
    "store-credit-basic",
    "store-credit-points",
    "store-credit-add-a-card",
    "store-credit-covers-all",
  ],
  exampleTitles: {
    "store-credit-points": "Points, and only a part of them",
    "store-credit-add-a-card": "Add a card by its code",
    "store-credit-covers-all": "When nothing is left to pay",
  },
  notes: [
    {
      id: "payment",
      title: "A payment and no discount",
      text: "Credit pays the order, and a discount makes it cheaper. So `due` is the whole total, and it stays what it is: tax, free delivery and the invoice go by it. For a code that lowers the price use Coupon Field.",
    },
    {
      id: "order",
      title: "What is used first",
      text: "A ticked source pays as much as is due and never more than it has. Of several, the one that runs out first pays first, and equal ones in the order of `sources`. One that the others leave nothing to stays ticked with 0.00.",
    },
    {
      id: "changes",
      title: "When the total changes",
      text: "A cheaper cart uses less, and a dearer one more again: all that is needed, or as far as the amount that was typed. `onValueChange` is called once with the new amounts. Your server has the last word, so check them against the balances when the order is placed.",
    },
    {
      id: "value",
      title: "Amounts you save",
      text: "An amount in `defaultValue` or `value` that pays all that is due, or all that the source has, stands for as much as is needed. A smaller one is a part that somebody chose, and doesn't grow.",
    },
    {
      id: "codes",
      title: "Adding a card",
      text: "StoreCreditCode sends the code without spaces and dashes. Put the card into `sources`: the gift card that comes is ticked at once, and the field closes. A refused code stays in the field with your reason.",
      code: 'async function add(code: string, pin: string) {\n  const answer = await fetch("/api/gift-cards", {\n    method: "POST",\n    body: JSON.stringify({ code, pin }),\n  });\n  // Not a refusal: "Could not check the code. Try again."\n  if (answer.status >= 500) throw new Error("The server has a problem.");\n  if (!answer.ok) return { error: await answer.text() };\n  await reloadSources();\n}',
    },
  ],
  props: [
    {
      component: "StoreCredit",
      rows: root,
      inherits: everyPropOf("fieldset", "Base UI Fieldset"),
    },
    {
      component: "StoreCreditSource",
      rows: source,
      inherits: {
        text: "className and style go to its frame, and to the checkbox every other prop of",
        label: "Checkbox",
        href: "/docs/components/checkbox/",
      },
    },
    {
      component: "StoreCreditCode",
      rows: { ...code, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  size: {
    limit: 6500,
    why: "It shares a sum out among several sources, and holds the field for a new card.",
  },
  variants: {
    axes: {
      variant: ["cards", "rows"],
      size: ["sm", "md"],
      state: ["none used", "used in part", "covers all", "a code refused", "run out", "loading"],
    },
    except: [
      {
        when: { variant: ["rows"], state: ["loading"] },
        why: "While it loads there are no sources yet, so nothing shows how they will be framed.",
      },
    ],
  },
  keyboard: [
    { keys: "Space", action: "Ticks a source, or takes it back." },
    {
      keys: "Enter",
      action:
        "In the field for a code, sends it. In an amount, takes it over. Neither sends the form around it.",
    },
  ],
  accessibility:
    'A fieldset with a checkbox for each source, named "Gift card ending in 4242". The balance, what stays on it and what is used are read after the name, and so is the reason why one can\'t be used. The amount is named after its source. What is left to pay is read out once a choice has rested for half a second. When a card is taken out, the focus goes to the source after it, or to the button that adds one.',
  variables: [
    {
      name: "--glowyx-store-credit-gap",
      default: "0.75rem",
      description: "The space between two cards.",
      part: "store-credit-list",
    },
  ],
} as const satisfies Item;
