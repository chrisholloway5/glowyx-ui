import type { PayButtonOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PayButtonOwnProps> = {
  amount: {
    type: "number | string | null",
    description:
      "The sum. From the press on, the button keeps the one that is being paid. 0 reads Place order.",
  },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the sum. Default: the MoneyProvider's, else the visitor's.",
  },
  onPay: {
    type: "(amount) => PayAnswer | Promise<PayAnswer>",
    description:
      'Pays. Return the promise of your request. It resolves with nothing when it is paid, with { status: "confirm" | "unclear" }, or with { error, notCharged? }. A rejected promise leaves the payment unclear.',
  },
  onCheck: {
    type: '() => Promise<"paid" | "failed" | "unclear">',
    description:
      'Asks how an unclear payment, or one to confirm, ended. The button calls it then instead of onPay, which comes back only after "failed".',
  },
  status: {
    type: '"idle" | "pending" | "confirm" | "unclear" | "paid" | "error"',
    description: "Where the payment stands, when you keep it yourself.",
  },
  onStatusChange: {
    type: "(status, details: { error?: unknown }) => void",
    description:
      "Called with each new status. error is what the promise of onPay or onCheck was rejected with. Without this handler it goes to the console.",
  },
  message: {
    type: "ReactNode",
    description: "The line below the button, in place of the one that goes with the status.",
  },
  action: {
    type: '"pay" | "order" | "subscribe" | "donate"',
    default: '"pay"',
    description: "What the button does, in words.",
  },
  slowAfter: {
    type: "number",
    default: "8000",
    description: "After how long the buyer is asked for patience, in milliseconds.",
  },
  blocked: {
    type: "ReactNode",
    description:
      "Why it can't go on yet, shown below. The button can still be pressed, and then pays nothing.",
  },
  onBlockedPress: {
    type: "() => void",
    description: "Called for a press while blocked is set. Lead to what is missing.",
  },
  terms: { type: "ReactNode", description: "What the buyer agrees to, above the button." },
  variant: {
    type: '"default" | "secondary" | "outline"',
    default: '"default"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"lg"',
    description: "32, 40 or 44px high, and more when the words need two lines.",
  },
  fullWidth: { type: "boolean", default: "true", description: "As wide as what it stands in." },
  labels: {
    type: "Partial<PayButtonLabels>",
    description:
      "The words. pay, order, subscribe, donate and paid take the written sum, or null for 0, and changed takes the new one. check, pending, slow, confirm, unclear, failed and notCharged are plain texts, and so are warning and error, which a screen reader reads before a message.",
  },
  className: {
    type: "string",
    description: "Goes to the element around the button and its lines, as style does.",
  },
};

export default {
  kind: "component",
  id: "pay-button",
  title: "Pay Button",
  description:
    "The last button of a checkout: says the sum, pays once, and never leaves it unclear.",
  category: "commerce",
  keywords: [
    "checkout button",
    "place order",
    "payment",
    "submit payment",
    "double payment",
    "donate",
  ],
  imports: ["PayButton"],
  usage:
    'export function Pay({ confirm }: { confirm: () => Promise<void> }) {\n  return <PayButton amount="64.90" currency="EUR" onPay={() => confirm()} />;\n}',
  clientUsage: true,
  examples: [
    "pay-button-basic",
    "pay-button-unclear",
    "pay-button-blocked",
    "pay-button-in-a-form",
    "pay-button-subscribe",
  ],
  exampleTitles: {
    "pay-button-unclear": "When the answer never comes",
    "pay-button-blocked": "Something is missing",
    "pay-button-subscribe": "With terms, and a refused card",
  },
  notes: [
    {
      id: "answers",
      title: "Refused, or unclear",
      text: "Resolve with an `error` only when the provider has said no. A request that timed out or lost its connection may have gone through: let its promise reject. The button then says that it isn't clear, and doesn't offer to pay again. Give it `onCheck` to find out, or show the buyer another way.",
      code: 'async function pay() {\n  const response = await fetch("/api/pay", { method: "POST" });\n  const result = await response.json();\n  if (result.declined) return { error: "Your card was declined.", notCharged: true };\n}',
    },
    {
      id: "not-charged",
      title: "You have not been charged",
      text: "It is what people want to know most, so it has to be true. The button says it only when you pass `notCharged`, and never by itself.",
    },
    {
      id: "server",
      title: "Once on the server too",
      text: "The button stops a second press, but not a second tab or a page that is loaded again. Send your provider an idempotency key that belongs to the order. A provider forgets such a key after a while, so look first whether the order is paid already, and let one payment at a time begin for it.",
    },
    {
      id: "form",
      title: "In a form",
      text: "It is a submit button. In a `Form`, pay in `onFormSubmit` and hand the `status` to the button: every rule of the fields is then checked first. With `onPay`, it runs instead of the submit, and only the browser's own rules are checked, such as `required`.",
    },
    {
      id: "after",
      title: "After paying",
      text: "The button stays as Paid. Go on to your page of thanks in `onStatusChange`, and move the focus to its heading.",
    },
    {
      id: "law",
      title: "Words the law asks for",
      text: "In some countries the button has to say that the order costs money. Write it in `labels`.",
      code: '<PayButton\n  action="order"\n  labels={{ order: (total) => "Zahlungspflichtig bestellen, " + total }}\n/>',
    },
  ],
  props: [
    {
      component: "PayButton",
      rows: props,
      inherits: {
        ...everyPropOf("button", "Base UI Button"),
        text: "The button, and ref with it, also takes every prop of",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline"],
      size: ["sm", "md", "lg"],
      action: ["pay", "order", "subscribe", "donate"],
      state: ["idle", "blocked", "pending", "confirm", "unclear", "paid", "error"],
    },
    except: [
      {
        when: { action: ["order", "subscribe", "donate"], state: ["unclear", "paid"] },
        why: "Once it is paid, or has to be checked, the button says the same whatever it was for.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action: "Pays, checks an unclear payment, or leads to what is missing.",
    },
    {
      keys: "Enter in a field",
      action: "The same as a press on the button, when it is the form's submit button.",
    },
  ],
  accessibility:
    "One button, named by its visible words with the sum. While it works it keeps the focus and is marked as disabled and busy. A screen reader hears that the payment is being processed, that it takes long, and that it is paid when it is quiet, and a refusal or an unclear end at once. A new sum is said, and a press within half a second of it pays nothing. The terms, and the reason why it can't go on, describe the button.",
  motion:
    "The check of a paid button comes in over 150 ms, and at once with reduced motion. The spinner then stands still.",
} as const satisfies Item;
