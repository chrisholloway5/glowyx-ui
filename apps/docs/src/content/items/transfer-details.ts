import type { TransferDetailsOwnProps, TransferDetailsRowOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<TransferDetailsOwnProps> = {
  name: { type: "string", description: "Who gets the money, as their bank knows them." },
  amount: { type: "MoneyAmount", description: 'What to pay in all: 64.9 or "64.90".' },
  iban: {
    type: "string",
    description:
      "With or without spaces: it is shown in groups of four, and copied without spaces.",
  },
  bic: { type: "string", description: "The code of the bank. Inside Europe nobody needs it." },
  bank: { type: "string", description: "The name of the bank." },
  reference: {
    type: "string",
    description: "What tells you whose payment it is. It is copied exactly as it is.",
  },
  rows: {
    type: "readonly { label, value, copy? }[]",
    description:
      "What other countries need, such as an account number and a sort code. copy is the bare text where that differs.",
  },
  due: { type: "PlainDate", description: 'The last day to pay: "2027-06-14".' },
  status: {
    type: '"waiting" | "received" | "short" | "expired"',
    default: '"waiting"',
    description:
      "Whether the money has come. short asks for the rest everywhere. With received and expired nothing can be copied or scanned.",
  },
  received: { type: "MoneyAmount", description: "What has come so far. short needs it." },
  code: {
    type: '"auto" | "none" | ReactNode',
    default: '"auto"',
    description:
      "The code for a bank's app: drawn for euros to an IBAN, none, or a drawing of your own.",
  },
  variant: {
    type: '"card" | "plain"',
    default: '"card"',
    description: "On a surface of its own, or without one.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text and the room of the rows." },
  currency: { type: "string", description: "The MoneyProvider's, when you leave it out." },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the amount and the day. The MoneyProvider's, or the visitor's. The copied amount has its comma or point.",
  },
  labels: {
    type: "Partial<TransferDetailsLabels>",
    description:
      "The words, for another language: title, the labels of the rows, copy, waiting, received, short, expired, code and the others.",
  },
  children: { type: "ReactNode", description: "More rows, as TransferDetailsRow." },
};

const row: PropDocs<TransferDetailsRowOwnProps> = {
  label: { type: "string", description: 'What it is: "Sort code".' },
  value: { type: "string", description: 'What to type for it: "12-34-56".' },
  copy: {
    type: "boolean | string",
    default: "true",
    description: 'Whether it can be copied, or the bare text to copy: "123456".',
  },
  copyLabel: {
    type: "string",
    description: "The name of its copy button. Made from the label, when you leave it out.",
  },
  hint: { type: "ReactNode", description: "A sentence below the value." },
  children: { type: "ReactNode", description: "How the value is shown, in place of its text." },
};

export default {
  kind: "component",
  id: "transfer-details",
  title: "Transfer Details",
  description:
    "What to type for a bank transfer, each part to copy, with a code for the bank's app.",
  category: "commerce",
  keywords: ["bank transfer", "iban", "sepa", "epc qr code", "girocode", "wire", "prepayment"],
  imports: ["TransferDetails"],
  usage:
    '<TransferDetails\n  name="Lindenhof Garden Supplies"\n  iban="DE89 3704 0044 0532 0130 00"\n  amount="64.90"\n  currency="EUR"\n  reference="Order 20417"\n/>',
  examples: [
    "transfer-details-basic",
    "transfer-details-other-countries",
    "transfer-details-too-little",
    "transfer-details-printed",
  ],
  exampleTitles: {
    "transfer-details-other-countries": "A sort code and an account number",
    "transfer-details-too-little": "Too little has come",
    "transfer-details-printed": "On a bill",
  },
  notes: [
    {
      id: "code",
      title: "When there is a code",
      text: "In euros and with an IBAN it draws the code that banking apps in Europe read. If the check digits of the IBAN are wrong, or a text is longer than the rules allow, it leaves the code out and says why in the console in development. A wrong code would send money astray.",
    },
    {
      id: "own-code",
      title: "The code by itself",
      text: "`transferCode` gives the text of that code, on a server too, for a PDF or an e-mail. Draw it at level M. For another country's code, pass your own drawing as `code`: with `short` it has to ask for the rest too.",
      code: 'encodeQr(transferCode({ name, iban, amount: "64.90", text: "Order 20417" }), { level: "M", boost: false })',
    },
    {
      id: "status",
      title: "Your server says when the money is there",
      text: "It asks no bank. Fetch the order again from time to time and pass `status`, with `received` when too little has come. Set `expired` once an order is gone, so that nobody pays for it.",
    },
  ],
  props: [
    { component: "TransferDetails", rows: props, inherits: renderNote("div") },
    { component: "TransferDetailsRow", rows: row, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      variant: ["card", "plain"],
      size: ["sm", "md"],
      code: ["with a code", "without"],
      state: ["waiting", "received", "paid too little", "expired"],
    },
  },
  size: {
    limit: 5200,
    why: "It writes and draws the code of the banks itself, checks the IBAN, and keeps rows, copying and code in step with what has come.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next copy button." },
    { keys: "Enter / Space", action: "Copies the value, or shows the code on a small screen." },
  ],
  accessibility:
    "A named group with a description list, so each value is read with its label, and the IBAN in groups of four. The buttons are named “Copy the IBAN” and say “Copied”. The code is an image with a name, and never the only way. When the status changes, its sentence is read out politely.",
  motion: "Nothing moves.",
  variables: [
    {
      name: "--glowyx-transfer-details-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of the card.",
    },
    {
      name: "--glowyx-transfer-details-pad",
      default: "1.25rem",
      description: "The space inside the card.",
    },
    {
      name: "--glowyx-transfer-details-code-size",
      default: "10rem",
      description: "How large the code to scan is.",
      part: "transfer-details-drawing",
    },
  ],
} as const satisfies Item;
