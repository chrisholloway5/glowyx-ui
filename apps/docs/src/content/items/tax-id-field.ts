import type { TaxIdFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<TaxIdFieldOwnProps> = {
  country: {
    type: "string",
    required: true,
    description:
      'The country of the company, by its code of two letters: "AT". Northern Ireland is "XI".',
  },
  value: { type: "string", description: "The text in the field, when you keep it yourself." },
  defaultValue: { type: "string", default: '""', description: "The text at the start." },
  onValueChange: {
    type: "(value: string, details: TaxIdFieldChangeDetails) => void",
    description:
      "Called with the text at every change. details has id, the number as registers want it, complete, whether it has the shape of the country, reason and event.",
  },
  onCheck: {
    type: "(id: string, signal: AbortSignal) => Promise<TaxIdResult>",
    description:
      "Asks your server about a number once it is whole and typing has rested for half a second. Where a longer number fits too, as in Romania, it waits until the field is left. Answer { status, name, address }, where status is valid, invalid or unavailable. A rejected promise counts as unavailable. signal ends when the answer isn't wanted any more.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onCheck threw. Without this handler it goes to the console.",
  },
  result: {
    type: "TaxIdResult | null",
    description:
      "The answer, when you keep it yourself. onCheck isn't called then. Null stands for none.",
  },
  pending: {
    type: "boolean",
    description: "Whether the number is being checked, when you keep it yourself.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the names of countries. Without it, the visitor's own.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
  variant: {
    type: '"outline" | "soft" | "plain"',
    default: '"outline"',
    description:
      "A border, a soft fill, or neither until it has the focus. A FieldVariantProvider around it can say it too.",
  },
  labels: {
    type: "Partial<TaxIdFieldLabels>",
    description:
      'The words, for another language: checking, invalid and unavailable are texts, and example, shape, foreign and valid are functions of what they name. Defaults: "Checking the number", "Not registered. Check for a typing mistake", "Can\'t be checked now. You can go on", "Such as ATU12345678", "Should look like ATU12345678", "A number of another country: Germany", "Registered to Lindner GmbH, Graz" or, without a name, "This number is registered".',
  },
  className: {
    type: "string",
    description: "Styles the box around the input and the line below it.",
  },
};

export default {
  kind: "component",
  id: "tax-id-field",
  title: "Tax ID Field",
  description: "A company's VAT or tax number in its country's shape, checked by your server.",
  category: "commerce",
  keywords: [
    "VAT number",
    "VIES",
    "tax number",
    "GSTIN",
    "CNPJ",
    "ABN",
    "B2B checkout",
    "USt-IdNr",
  ],
  imports: ["Field", "FieldLabel", "TaxIdField"],
  usage:
    'export function CompanyNumber() {\n  return (\n    <Field name="vat">\n      <FieldLabel>VAT number</FieldLabel>\n      <TaxIdField country="AT" />\n    </Field>\n  );\n}',
  examples: [
    "tax-id-field-basic",
    "tax-id-field-check",
    "tax-id-field-country",
    "tax-id-field-form",
  ],
  exampleTitles: {
    "tax-id-field-check": "Checked by a register",
    "tax-id-field-country": "Following the country",
    "tax-id-field-form": "When the register is down",
  },
  notes: [
    {
      id: "register",
      title: "Asking a register",
      text: "Your server asks, not the browser: registers such as the EU's VIES don't answer other people's pages. Pass on what it says as one of three answers. A register that is down is `unavailable` and not `invalid`, or a customer with a right number is turned away. The registered name is there to be compared, and fills in nothing.",
      code: 'async function check(id: string, signal: AbortSignal): Promise<TaxIdResult> {\n  const answer = await fetch("/api/tax-id/" + encodeURIComponent(id), { signal });\n  // A rejected promise means: could not be asked.\n  if (!answer.ok) throw new Error("No answer from the register.");\n  return answer.json();\n}',
    },
    {
      id: "no-blocking",
      title: "It holds nothing back",
      text: "Neither a wrong shape nor a register's no stops the form, since shapes change and a new number takes days to be listed. Your server decides whether the bill has tax on it. To insist, give the `Field` around it a `validate`.",
    },
    {
      id: "shapes",
      title: "The countries it knows",
      text: "The 27 of the EU, Northern Ireland, the United Kingdom, Switzerland, Norway, Iceland, Australia, New Zealand, India, Canada, Mexico and Brazil, whose new numbers with letters pass too. It looks at the shape only and not at check digits. For any other country the field takes every text: ask `taxIdFormat(country)`, which is null then, and leave the field out.",
    },
    {
      id: "tidy",
      title: "What it tidies",
      text: "Spaces, dots, dashes and small letters go when the field is left or Enter is pressed, and the letters in front are added once: `u 1234 5678` becomes `ATU12345678`. MWST, TVA, IVA and MVA behind a Swiss or Norwegian number go too. A number without the right shape stays as it was typed. A number that was there from the start is sent as it is until somebody changes it, so call `normalizeTaxId` on your server as well.",
      code: 'normalizeTaxId("CHE-123.456.789 MWST", "CH"); // "CHE123456789"\nnormalizeTaxId("gr 123456789", "GR"); // "EL123456789"\ntaxIdFormat("GR")?.example; // "EL123456789"\ntaxIdCountry("EL123456789"); // "GR"',
    },
  ],
  props: [
    {
      component: "TaxIdField",
      rows,
      inherits: {
        text: "Every other prop but type and render goes to the input, and so does ref. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      state: [
        "empty",
        "checking",
        "registered",
        "wrong shape",
        "not registered",
        "cannot be checked",
        "disabled",
      ],
    },
  },
  keyboard: [
    { keys: "Enter", action: "Tidies the number, and sends the form." },
    { keys: "Tab", action: "Leaves the field, which tidies the number and looks at its shape." },
  ],
  accessibility:
    "The line below describes the input, so the example is read with it. A wrong shape, a number of another country and the answer of the register are said once, politely. While a number is checked the box is marked as busy. Only a number that isn't registered is marked as wrong. Capitals are switched on for phones, spelling is off, and the number reads from left to right on every page.",
  motion:
    "Nothing moves. The line below is always there, and the spinner comes only when an answer takes longer than 0.2 seconds.",
} as const satisfies Item;
