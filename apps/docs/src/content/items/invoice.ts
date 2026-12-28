import type {
  InvoiceFactsOwnProps,
  InvoiceHeaderOwnProps,
  InvoiceLine,
  InvoiceLinesOwnProps,
  InvoiceNotesOwnProps,
  InvoiceOwnProps,
  InvoicePartyOwnProps,
  InvoicePaymentOwnProps,
  InvoiceTax,
  InvoiceTaxesOwnProps,
  InvoiceTotalsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<InvoiceOwnProps> = {
  currency: {
    type: "string",
    required: true,
    description: "The currency of every amount, as an ISO 4217 code such as “EUR”.",
  },
  number: {
    type: "string | null",
    description: "Its number, as your books have it. A draft has none yet, and says “Draft”.",
  },
  kind: {
    type: '"invoice" | "quote" | "credit-note" | "receipt"',
    default: '"invoice"',
    description: "What it is: its title, and what the last day means.",
  },
  status: {
    type: '"draft" | "open" | "paid" | "overdue" | "void" | "refunded"',
    description:
      "A word beside the number. Default: none, or draft without a number. A void one has the word across the sheet too.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: '"en"',
    description:
      "The language of its dates, amounts and countries. It is the bill's own, whatever the page around it has.",
  },
  paper: {
    type: '"a4" | "letter" | "none"',
    default: '"a4"',
    description:
      "The sheet it stands on. none is as wide as its place and has no frame, for a card or a dialog.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of the title. The titles of the parts are one below it.",
  },
  labels: {
    type: "Partial<InvoiceLabels>",
    description: "The words, for another language or other terms, such as “VAT” for tax.",
  },
};

const header: PropDocs<InvoiceHeaderOwnProps> = {
  children: { type: "ReactNode", description: "The one who sends it: a logo, a name." },
};

const party: PropDocs<InvoicePartyOwnProps> = {
  title: {
    type: "ReactNode",
    required: true,
    description: "Who it is in this bill, such as “Billed to”.",
  },
  address: {
    type: "Address | null",
    description: "Its name and address, written the way its country does.",
  },
  from: {
    type: "string",
    description:
      "The country the bill is sent from, such as “IE”. Its own name is left out, as on a letter.",
  },
  taxId: { type: "string", description: "Its number at the tax office." },
  children: {
    type: "ReactNode",
    description: "What else belongs to it, such as an email address or a department.",
  },
};

const facts: PropDocs<InvoiceFactsOwnProps> = {
  issued: { type: "string", description: "The day it was written, such as “2027-01-06”." },
  delivered: {
    type: "string | { start: string; end: string }",
    description:
      "When it was delivered or done, which many countries ask for: a day, or the first and the last.",
  },
  due: { type: "string", description: "The last day to pay. On a quote, the last day it holds." },
  facts: {
    type: "readonly { label: ReactNode; value: ReactNode }[]",
    description: "What else there is to know, such as an order number.",
  },
};

const lines: PropDocs<InvoiceLinesOwnProps> = {
  lines: {
    type: "readonly InvoiceLine[]",
    required: true,
    description: "What is on the bill. Without any it draws nothing.",
  },
  columns: {
    type: 'readonly ("quantity" | "unitPrice" | "taxRate" | "discount")[]',
    description:
      "What stands between the description and the amount. Default: what any of the lines has.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Rows of 40px, or of 32px for a long bill.",
  },
};

const line: PropDocs<InvoiceLine> = {
  description: { type: "ReactNode", required: true, description: "What it is." },
  detail: { type: "ReactNode", description: "More about it, below." },
  quantity: {
    type: "number | string",
    description: "How many. A text such as “1.50” keeps all of its digits.",
  },
  unit: { type: "string", description: "What is counted, in the bill's language: “h”, “boxes”." },
  unitPrice: {
    type: "number | string",
    description: "What one costs. A price of less than a cent keeps its digits.",
  },
  taxRate: { type: "number | string", description: "In per cent, such as 23." },
  discount: {
    type: "number | string",
    description: "An amount such as “5.00”, or a part of the price such as “10%”.",
  },
  total: { type: "number | string", required: true, description: "What the line comes to." },
};

const taxes: PropDocs<InvoiceTaxesOwnProps> = {
  taxes: {
    type: "readonly InvoiceTax[]",
    required: true,
    description: "A row for each rate. Without any it draws nothing.",
  },
};

const tax: PropDocs<InvoiceTax> = {
  rate: {
    type: "number | string | null",
    description:
      "In per cent, such as 23. Leave it out where no tax is charged, and say why in the note.",
  },
  net: { type: "number | string", required: true, description: "What is taxed at this rate." },
  tax: { type: "number | string", required: true, description: "The tax on it." },
  note: {
    type: "ReactNode",
    description: "Such as “Reverse charge: the customer accounts for the VAT”.",
  },
};

const totals: PropDocs<InvoiceTotalsOwnProps> = {
  total: { type: "number | string", required: true, description: "What it comes to." },
  rows: {
    type: "readonly { label: ReactNode; amount: number | string }[]",
    description:
      "What stands above the total, such as the net amount, a tax or shipping. Below 0 for what is taken off.",
  },
  paid: { type: "number | string", description: "What was paid already." },
  due: {
    type: "number | string",
    description: "What is left to pay. It is the large one, and the total is without it.",
  },
};

const payment: PropDocs<InvoicePaymentOwnProps> = {
  title: { type: "ReactNode", description: "Default “Payment”, from the labels." },
  details: {
    type: "readonly { label: ReactNode; value: ReactNode }[]",
    description: "What a bank needs, such as an IBAN and a reference.",
  },
  code: { type: "ReactNode", description: "A QR code of yours." },
  children: {
    type: "ReactNode",
    description: "A sentence, or a piece of your own, such as Transfer Details.",
  },
};

const notes: PropDocs<InvoiceNotesOwnProps> = {
  title: { type: "ReactNode", description: "Such as “Terms”. Default: none." },
  children: { type: "ReactNode", description: "What has to be said. Its line breaks stay." },
};

const list = {
  text: "Also takes any attribute of a table, as",
  label: "Table",
  href: "/docs/components/table/",
};

export default {
  kind: "component",
  id: "invoice",
  title: "Invoice",
  description: "A bill people can read, print and check, with several tax rates and any currency.",
  category: "commerce",
  keywords: ["bill", "receipt", "quote", "credit note", "VAT", "tax", "billing", "accounting"],
  imports: ["Invoice", "InvoiceHeader", "InvoiceFacts", "InvoiceLines", "InvoiceTotals"],
  usage:
    '<Invoice number="2027-014" status="open" currency="EUR" locale="en-IE">\n  <InvoiceHeader>Harbour Studio</InvoiceHeader>\n  <InvoiceFacts issued="2027-01-06" due="2027-02-05" />\n  <InvoiceLines\n    lines={[{ description: "Fitting", quantity: 2, unit: "h", unitPrice: "90.00", total: "180.00" }]}\n  />\n  <InvoiceTotals rows={[{ label: "VAT 23%", amount: "41.40" }]} total="221.40" />\n</Invoice>',
  examples: [
    "invoice-basic",
    "invoice-two-rates",
    "invoice-credit-note",
    "invoice-another-language",
    "invoice-print",
  ],
  exampleTitles: {
    "invoice-basic": "A bill with one rate",
    "invoice-two-rates": "A receipt with a table of taxes",
    "invoice-credit-note": "A credit note without tax",
    "invoice-another-language": "German words and francs",
    "invoice-print": "A quote to print",
  },
  notes: [
    {
      id: "reckons-nothing",
      title: "It reckons nothing",
      text: "Whether tax is rounded for each line or once for the whole bill is a matter of law and of your books, so every figure is shown as you give it. While you develop, a warning in the console says when the lines, the taxes and the total don't agree by more than a cent for each line, or when `due` isn't the total less what is paid. Give amounts as texts such as `\"1020.00\"`, which stay exact.",
    },
    {
      id: "language",
      title: "The customer's language",
      text: "A bill is written for the one who gets it, not for the one who looks at it. So `locale` and `currency` are its own, and a provider around it changes nothing. The words are `labels`: hand over all of them for a language, as in the example with German ones. The sheet says its language to screen readers, and is written from right to left where the language is.",
    },
    {
      id: "taxes",
      title: "Bills without tax",
      text: "A rate of 0% explains nothing. Where the customer accounts for the tax, or the goods are exempt, leave `rate` out and write the reason in `note`. What a bill has to say in your country is for you to check.",
      code: '<InvoiceTaxes\n  taxes={[{ net: "960.00", tax: "0.00", note: "Reverse charge: the customer accounts for the VAT" }]}\n/>',
    },
    {
      id: "paper",
      title: "On paper",
      text: "It is printed black on white, from a dark page too, without its frame. The heads of the table come again on each sheet, no line is split between two, and the totals stay with the last line. With usePrint, as in the last example, it is printed without the page around it. The numbers of the pages are the browser's to print, as CSS can't do that everywhere.",
    },
    {
      id: "phone",
      title: "On a phone",
      text: "Where it has less than 34rem of room, the table becomes a list: the description and the amount, and below them the quantity, the price, the tax and the discount. Nothing scrolls sideways. It stays a table for a screen reader.",
    },
  ],
  props: [
    {
      component: "Invoice",
      rows: root,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any article attribute. More on render in",
      },
    },
    {
      component: "InvoiceHeader",
      rows: header,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any header attribute. More on render in",
      },
    },
    { component: "InvoiceParty", rows: party, inherits: renderNote("div") },
    {
      component: "InvoiceFacts",
      rows: facts,
      inherits: { ...renderNote("div"), text: "Also takes any dl attribute. More on render in" },
    },
    { component: "InvoiceLines", rows: lines, inherits: list },
    { component: "InvoiceLine", rows: line },
    { component: "InvoiceTaxes", rows: taxes, inherits: list },
    { component: "InvoiceTax", rows: tax },
    {
      component: "InvoiceTotals",
      rows: totals,
      inherits: { ...renderNote("div"), text: "Also takes any dl attribute. More on render in" },
    },
    { component: "InvoicePayment", rows: payment, inherits: renderNote("div") },
    { component: "InvoiceNotes", rows: notes, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      kind: ["invoice", "quote", "credit-note", "receipt"],
      status: ["draft", "open", "paid", "overdue", "void", "refunded"],
      paper: ["a4", "letter", "none"],
    },
    except: [
      {
        when: { kind: ["quote"], status: ["paid", "overdue", "refunded"] },
        why: "Nothing is owed on a quote, and nothing paid.",
      },
      {
        when: { kind: ["receipt"], status: ["overdue"] },
        why: "A receipt is for what was paid.",
      },
      {
        when: { kind: ["credit-note"], status: ["paid"] },
        why: "A credit note is refunded, not paid.",
      },
    ],
  },
  size: {
    limit: 5400,
    why: "Ten parts, a table that becomes a list, and the words and looks of four kinds of paper.",
  },
  accessibility:
    "An article named by what it is and its number, such as “Invoice 2027-014”. The lines and the taxes are tables with heads and a name, on a phone too. The totals are a description list with the currency in each amount. The status is a word, and the one across a void sheet is hidden from screen readers. The tables take the focus only where they are wider than their place.",
  motion: "Nothing moves.",
  variables: [
    {
      name: "--glowyx-invoice-radius",
      type: "radius",
      default: "var(--glowyx-card-radius, var(--glowyx-radius-card, calc(var(--radius) * 1.25)))",
      description: "The corner of the sheet.",
    },
    {
      name: "--glowyx-invoice-pad",
      default: "3rem",
      description:
        "The space from the edge of the sheet on the screen. On paper it's the printer's margin.",
      part: "invoice-sheet",
    },
    {
      name: "--glowyx-invoice-gap",
      default: "2.5rem",
      description: "The space between two parts of the sheet.",
      part: ["invoice-header", "table-container"],
    },
  ],
} as const satisfies Item;
