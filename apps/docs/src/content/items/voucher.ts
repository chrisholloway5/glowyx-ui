import type {
  VoucherActionOwnProps,
  VoucherCodeOwnProps,
  VoucherOwnProps,
  VoucherTermsOwnProps,
  VoucherTitleOwnProps,
  VoucherValueOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VoucherOwnProps> = {
  kind: {
    type: '"coupon" | "gift-card"',
    default: '"coupon"',
    description: "An offer, or money on a card, whose code is hidden at first.",
  },
  status: {
    type: '"available" | "collected" | "used" | "expired"',
    default: '"available"',
    description:
      "Where it stands. It turns collected by itself once onCollect has worked, and expired once until has passed.",
  },
  from: { type: "PlainDate", description: 'Its first day: "2027-05-01".' },
  until: {
    type: "PlainDate",
    description: 'Its last day, which counts to its end: "2027-05-31".',
  },
  timeZone: {
    type: "string",
    description: 'Where those days are counted: "Europe/Berlin". The visitor\'s, when left out.',
  },
  now: {
    type: "InstantLike | null",
    description:
      "The time on the server. Without it, whether a day has passed is known only in the browser.",
  },
  variant: {
    type: '"ticket" | "card" | "plain"',
    default: '"ticket"',
    description: "With a stub to tear off, a plain card, or no surface at all.",
  },
  orientation: {
    type: '"auto" | "horizontal" | "vertical"',
    default: '"auto"',
    description:
      "What it is worth beside the rest, or above it. auto puts it beside from a width of 24rem on.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The room, the text and the buttons.",
  },
  picture: {
    type: "ReactNode",
    description:
      "What lies behind the words of a gift card, such as an img or an Aurora. A gradient, when left out.",
  },
  currency: { type: "string", description: "The MoneyProvider's, when you leave it out." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of money and days. The MoneyProvider's, or the visitor's.",
  },
  labels: {
    type: "Partial<VoucherLabels>",
    description:
      "The words, for another language: off, free, until, ends, collected, used, expired, copyCode and the others.",
  },
};

const value: PropDocs<VoucherValueOwnProps> = {
  amount: { type: "MoneyAmount", description: "What it takes off, or what is on a gift card." },
  percent: { type: "number", description: "Per cent that it takes off. 100 reads “Free”." },
  balance: {
    type: "MoneyAmount",
    description: "What is left on a gift card that was used in part.",
  },
  children: { type: "ReactNode", description: 'Words of your own, such as "Free delivery".' },
};

const title: PropDocs<VoucherTitleOwnProps> = {
  headingLevel: { type: "2 | 3 | 4 | 5 | 6", default: "3", description: "Which heading it is." },
};

const code: PropDocs<VoucherCodeOwnProps> = {
  value: {
    type: "string",
    description: "The code. Without one it draws nothing until onCollect has given one.",
  },
  hidden: {
    type: "boolean",
    default: "true for a gift card",
    description: "Shows only its end until somebody asks for it.",
  },
  children: {
    type: "ReactNode",
    description:
      "The code drawn for a till, such as a QrCode. While the code is hidden, this is too.",
  },
};

const terms: PropDocs<VoucherTermsOwnProps> = {
  children: {
    type: "ReactNode",
    description: 'What people have to know, always in sight: "From €40, not on gift cards".',
  },
  more: { type: "ReactNode", description: "All the rest, behind a button." },
};

const action: PropDocs<VoucherActionOwnProps> = {
  onCollect: {
    type: "() => VoucherAnswer | Promise<VoucherAnswer>",
    description:
      'Puts it with what the customer has. Resolve with nothing, with { code: "SPRING15" }, or with { error: "All are gone" }.',
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onCollect threw. Without it that goes to the console.",
  },
  href: {
    type: "string",
    description: "The goods it is for: a link in place of the button, or after collecting.",
  },
  children: {
    type: "ReactNode",
    description: "The word on the button, or on the link when there is no onCollect.",
  },
};

export default {
  kind: "component",
  id: "voucher",
  title: "Voucher",
  description: "A coupon or gift card as a thing: its worth, code, terms and until when it holds.",
  category: "commerce",
  keywords: ["coupon", "gift card", "discount code", "promo code", "offer", "ticket"],
  imports: [
    "Voucher",
    "VoucherValue",
    "VoucherTitle",
    "VoucherTerms",
    "VoucherCode",
    "VoucherAction",
  ],
  usage:
    '<Voucher until="2027-05-31">\n  <VoucherValue percent={15} />\n  <VoucherTitle>Spring coats</VoucherTitle>\n  <VoucherTerms>From €40, on coats only</VoucherTerms>\n  <VoucherCode value="SPRING15" />\n  <VoucherAction href="/coats" />\n</Voucher>',
  examples: [
    "voucher-basic",
    "voucher-gift-card",
    "voucher-to-scan",
    "voucher-list",
    "voucher-ended",
  ],
  exampleTitles: {
    "voucher-gift-card": "With what is left on it",
    "voucher-to-scan": "A code for the till",
    "voucher-list": "Several offers",
    "voucher-ended": "Used and expired",
  },
  notes: [
    {
      id: "terms",
      title: "Say the terms on it",
      text: "People are cross at a till when an offer doesn't hold for what they carry. So say from what sum and on which goods in `VoucherTerms`, where it always shows, and put the rest in `more`. In development a coupon without terms warns in the console.",
    },
    {
      id: "last-day",
      title: "The last day counts to its end",
      text: "`until` holds until midnight in `timeZone`: name your shop's, or somebody abroad loses the last evening. On the server it can't know the visitor's day. Pass `now` if an expired one must be right in the first picture too.",
    },
    {
      id: "gift-card",
      title: "The code of a gift card is money",
      text: "It isn't in the page until somebody presses “Show the code”, and it can be copied without showing it. It is still in the data you send to the browser, so send it to its owner only.",
      code: '<VoucherCode value="GIFT-9KQ2-4F2A" />',
    },
    {
      id: "server",
      title: "It lowers no price",
      text: "It shows an offer. Whether a code is right and what it takes off is for your server, and Coupon Field is where people type one.",
    },
  ],
  props: [
    {
      component: "Voucher",
      rows: props,
      inherits: {
        text: "Also takes any attribute of an article. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "VoucherValue", rows: value, inherits: renderNote("div") },
    {
      component: "VoucherTitle",
      rows: title,
      inherits: {
        text: "Also takes any attribute of a heading. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "VoucherTerms", rows: terms, inherits: renderNote("div") },
    { component: "VoucherCode", rows: code, inherits: renderNote("div") },
    { component: "VoucherAction", rows: action, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      kind: ["coupon", "gift-card"],
      variant: ["ticket", "card", "plain"],
      orientation: ["horizontal", "vertical"],
      size: ["sm", "md"],
      status: ["available", "collected", "used", "expired"],
    },
  },
  size: {
    limit: 5400,
    why: "It is a coupon and a gift card in one: two arrangements with a cut edge, days in a time zone, a code that hides, and an offer to collect.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next button or link of the voucher." },
    {
      keys: "Enter / Space",
      action: "Collects it, shows or copies its code, or opens all terms.",
    },
  ],
  accessibility:
    "An article named by its worth and its title: “15% off Spring coats”. Where it stands is a word, never only a colour. A hidden code reads “Code ending in 4F2A”. After collecting, that is said politely and the focus goes to what took the place of the button: the link to the goods, or the button that copies the code. The cut edge is only drawn, and it becomes a plain border in forced colours and on paper.",
  motion: "Only the arrow beside “All terms” turns, over 150 ms. With reduced motion it doesn't.",
  variables: [
    {
      name: "--glowyx-voucher-pad",
      default: "1.25rem",
      description: "The space inside the ticket or the card.",
      part: "voucher-grid",
    },
    {
      name: "--glowyx-voucher-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
