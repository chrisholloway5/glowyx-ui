import type { EmailButtonOwnProps, EmailButtonRowOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs, PropRow } from "../types.ts";

const align: PropRow = {
  type: '"start" | "center" | "end"',
  description: "Where it stands. Default: as the section around it.",
};

const button: PropDocs<EmailButtonOwnProps> = {
  href: {
    type: "string",
    description: "Required. Where it leads: a whole address, with https:// and your site.",
  },
  children: { type: "ReactNode", description: 'Required. What happens then: "See your order".' },
  variant: {
    type: '"default" | "outline" | "plain"',
    default: '"default"',
    description: "Filled, with a line around it, or words alone. An email has one that is filled.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "44 or 52px high." },
  width: {
    type: '"auto" | "full"',
    default: '"auto"',
    description: "As wide as its words, or as its section.",
  },
  align,
  fallback: {
    type: "boolean",
    default: "false",
    description:
      "Writes the address beneath, to copy where a press does nothing: for an email that somebody can't do without, such as one that confirms an address.",
  },
  fallbackLabel: {
    type: "ReactNode",
    default: '"If the button does nothing, open this address:"',
    description: "The words before that address.",
  },
  space: { type: "number", default: "16", description: "The space below it, in px." },
};

const row: PropDocs<EmailButtonRowOwnProps> = {
  align: { ...align, description: "Where they stand. Default: as the section around them." },
  children: {
    type: "ReactNode",
    description: "Required. Two EmailButtons, the more likely one first.",
  },
};

export default {
  kind: "component",
  id: "email-button",
  title: "Email Button",
  description: "A button for an email that can be pressed anywhere on its face, without a picture.",
  category: "commerce",
  keywords: [
    "email cta",
    "call to action",
    "newsletter button",
    "confirm email",
    "bulletproof button",
  ],
  needs: ["email-frame"],
  imports: ["EmailButton", "EmailSection", "EmailText"],
  usage:
    '<EmailSection>\n  <EmailText>Your order is on its way.</EmailText>\n  <EmailButton href="https://alder.example/orders/2041">See your order</EmailButton>\n</EmailSection>',
  examples: ["email-button-basic", "email-button-row", "email-button-confirm"],
  exampleTitles: {
    "email-button-row": "Yes and no",
    "email-button-confirm": "With its address beneath",
  },
  notes: [
    {
      id: "frame",
      title: "Inside an Email Frame",
      text: "The colours, the font and the corners come from the `EmailFrame` around it. `renderEmail` writes what is sent, with the address behind the words in the text version.",
    },
    {
      id: "outlook",
      title: "In Outlook on Windows",
      text: "The older Outlook on Windows knows neither round corners nor space inside a link. There the button is square and as large as elsewhere, and a press has to meet the words. This follows from what is published about it: we haven't tried it in that program.",
    },
    {
      id: "words",
      title: "Words that stand alone",
      text: "Whoever has an email read out may go from link to link. So write what happens, such as `See your order`, and not `Click here`.",
    },
  ],
  props: [
    { component: "EmailButton", rows: button, inherits: emailPartNote("a", "link") },
    { component: "EmailButtonRow", rows: row, inherits: emailPartNote("div") },
  ],
  variants: {
    axes: {
      variant: ["default", "outline", "plain"],
      size: ["md", "lg"],
      width: ["auto", "full"],
    },
  },
  accessibility:
    "A link with the words you give it, at least 44px high. The plain one is underlined, so that colour isn't its only sign. `renderEmail` says when your words are hard to read on your colour.",
} as const satisfies Item;
