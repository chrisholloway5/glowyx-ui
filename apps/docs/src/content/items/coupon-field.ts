import type { CouponFieldChipOwnProps, CouponFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const currency: PropRow = {
  type: "string",
  description: 'The currency of the savings, such as "EUR". Without it, that of the MoneyProvider.',
};
const locale: PropRow = {
  type: "Intl.LocalesArgument",
  description: "The language the savings are written in. Without it, that of the MoneyProvider.",
};

const field: PropDocs<CouponFieldOwnProps> = {
  onApply: {
    type: "(code: string) => CouponAnswer | Promise<CouponAnswer>",
    description:
      'Checks a code and adds it to codes. Answer nothing when it counts, or { error: "Expired on 3 May" }. An empty text says that the code isn\'t known, a rejected promise that it could not be checked.',
  },
  codes: {
    type: "CouponCode[]",
    default: "[]",
    description:
      "The codes that count now: code, label, saving, automatic, and error for one that stopped counting.",
  },
  onRemove: {
    type: "(code: string) => void",
    description: "Called for a press on the cross of a chip. Take the code out of codes.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onApply threw. Without this handler it goes to the console.",
  },
  open: { type: "boolean", description: "Whether the field shows, when you keep it yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Shows the field from the start. Else a quiet link opens it.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the link opens the field.",
  },
  defaultCode: {
    type: "string",
    description:
      "A code to begin with, from the link of a campaign. The field is open then, and nothing is sent.",
  },
  normalize: {
    type: "(text: string) => string",
    description:
      "Tidies what was typed before it is sent. By default every space goes, and small and capital letters stay as they are.",
  },
  maxCodes: {
    type: "number",
    default: "Infinity",
    description:
      "How many codes may be used together. When there are as many, the field goes. Automatic ones don't count.",
  },
  pending: {
    type: "boolean",
    description: "Whether a code is being checked, when you keep it yourself.",
  },
  error: {
    type: "ReactNode",
    description: "What is wrong with the code in the field, when you keep it yourself.",
  },
  label: {
    type: "ReactNode",
    default: '"Discount code"',
    description: "Stands above the field, always. There is no placeholder.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "A field of 32 or 40px." },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  labels: {
    type: "Partial<CouponFieldLabels>",
    description:
      "The other words: open, apply, empty, unknown, failed, present, remove, applied, removed and list.",
  },
  currency,
  locale,
};

const chip: PropDocs<CouponFieldChipOwnProps> = {
  code: { type: "string", description: 'The code, such as "SPRING".' },
  label: { type: "ReactNode", description: 'What it gives, such as "10% off".' },
  saving: {
    type: "MoneyAmount | null",
    description: "What it takes off, as a number above 0. It is written with a minus.",
  },
  automatic: {
    type: "boolean",
    default: "false",
    description: "A discount that comes by itself. It has no button to remove it.",
  },
  error: { type: "ReactNode", description: "Why it doesn't count any more." },
  onRemove: {
    type: "() => void",
    description: "Called for a press on its cross. Without it there is none.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the cross out of use." },
  size: { type: '"sm" | "md"', default: '"md"', description: "28 or 32px high." },
  removeLabel: {
    type: "string",
    default: '"Remove code SPRING"',
    description: "The name of its button.",
  },
  currency,
  locale,
};

export default {
  kind: "component",
  id: "coupon-field",
  title: "Coupon Field",
  description: "Takes a discount code, checks it, and lists the codes that count.",
  category: "commerce",
  keywords: ["promo code", "discount code", "voucher", "coupon input", "gift code"],
  imports: ["CouponField"],
  usage:
    'export function Discount({ codes, apply, remove }: DiscountProps) {\n  return <CouponField currency="EUR" codes={codes} onApply={apply} onRemove={remove} />;\n}\n\ninterface DiscountProps {\n  codes: { code: string; label: string; saving: string }[];\n  apply: (code: string) => Promise<{ error?: string }>;\n  remove: (code: string) => void;\n}',
  clientUsage: true,
  examples: [
    "coupon-field-basic",
    "coupon-field-several",
    "coupon-field-no-longer-valid",
    "coupon-field-from-a-link",
  ],
  exampleTitles: {
    "coupon-field-several": "Codes that go together",
    "coupon-field-no-longer-valid": "When a code stops counting",
    "coupon-field-from-a-link": "A code from a link",
  },
  notes: [
    {
      id: "answer",
      title: "Say why",
      text: 'Answer with the reason: "Expired on 3 May" or "Needs goods for €50" tells people what to do, "Invalid" doesn\'t. The code stays in the field, and is selected when somebody comes back to it.',
      code: 'async function apply(code: string) {\n  const answer = await fetch("/api/cart/codes", { method: "POST", body: code });\n  // Not a refusal: "Could not check the code. Try again."\n  if (answer.status >= 500) throw new Error("The server has a problem.");\n  if (!answer.ok) return { error: await answer.text() };\n  await reloadCart();\n}',
    },
    {
      id: "stopped",
      title: "When a code stops counting",
      text: "Taking goods out of the cart can bring it below what a code asks for. Keep the code in `codes` and give it an `error`: the chip says why, where a code that vanished would only leave a higher total.",
    },
    {
      id: "form",
      title: "In a checkout form",
      text: "It has no `name` and sends nothing with the form around it, and Enter in the field applies the code. A code that was typed and not applied is lost, so look at `codes` on your server and never at the field.",
    },
  ],
  props: [
    {
      component: "CouponField",
      rows: { ...field, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CouponFieldChip",
      rows: { ...chip, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      state: [
        "collapsed",
        "open",
        "checking",
        "refused",
        "applied",
        "automatic",
        "no longer valid",
      ],
    },
  },
  size: {
    limit: 3600,
    why: "A field, a list and a link that take each other's place, with a sentence for each way a code can end.",
  },
  keyboard: [
    { keys: "Enter in the field", action: "Applies the code. It never sends the form around it." },
    {
      keys: "Enter or Space on the link",
      action: "Opens the field, which takes the focus.",
    },
    {
      keys: "Enter or Space on a cross",
      action: "Removes the code. The focus moves to the field, or to the link that opens it.",
    },
  ],
  accessibility:
    'The field has a label that stays, and a reason that describes it and is read at once. The focus stays in it. A code that counts is said once, with what it saves: "SPRING applied, you save €9.80". So is one that was removed, and the reason of one that stopped counting. A chip\'s button is called "Remove code SPRING". While a code is being checked, Apply keeps the focus, is marked as disabled and busy, and a second press sends nothing.',
  motion:
    "The field comes in over 150 ms when the link opens it. With reduced motion it is there at once. The spinner on Apply comes after 150 ms, so that a quick answer doesn't flicker.",
  variables: [
    {
      name: "--glowyx-coupon-field-radius",
      type: "radius",
      default: "1rem",
      description: "The corner of an applied code.",
      part: "coupon-field-chip-pill",
    },
  ],
} as const satisfies Item;
