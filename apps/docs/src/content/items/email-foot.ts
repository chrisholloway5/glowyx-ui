import type { EmailFootOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs } from "../types.ts";

const foot: PropDocs<EmailFootOwnProps> = {
  sender: {
    type: "{ name: string; address?: string }",
    description:
      "Who sends it. In many countries the law asks for an address. Each line of address stands alone.",
  },
  reason: {
    type: "ReactNode",
    description: 'Why this person gets it: "You get this because you signed up on alder.example."',
  },
  kind: {
    type: '"news" | "service"',
    default: '"news"',
    description:
      "news is what people can say no to, and renderEmail asks for unsubscribe then. service is about an order or an account.",
  },
  unsubscribe: {
    type: "string",
    description: "Where one press ends these emails, without a password.",
  },
  settings: { type: "string", description: "Where people choose which emails they get." },
  links: {
    type: "readonly EmailFootLink[]",
    description: "Other places, each with a label and an href: help, the email as a page.",
  },
  social: {
    type: "readonly EmailFootLink[]",
    description:
      "Where else you are. Those with an icon, the address of a picture of 24px, show it, and their label while pictures are blocked.",
  },
  align: { type: '"start" | "center"', default: '"center"', description: "Where its text stands." },
  labels: {
    type: "Partial<EmailFootLabels>",
    description: "The words of its own links: unsubscribe and settings.",
  },
};

export default {
  kind: "component",
  id: "email-foot",
  title: "Email Foot",
  description: "The end of an email: who sent it and why, an address, and the way out of the list.",
  category: "navigation",
  keywords: ["email footer", "unsubscribe", "newsletter footer", "sender address", "imprint"],
  needs: ["email-frame"],
  imports: ["EmailFoot"],
  usage:
    '<EmailFoot\n  sender={{ name: "Alder Bakery", address: "4 Mill Lane, Brindlemoor" }}\n  reason="You get this because you signed up on alder.example."\n  unsubscribe="https://alder.example/unsubscribe?id=7"\n/>',
  examples: ["email-foot-basic", "email-foot-service", "email-foot-start"],
  exampleTitles: {
    "email-foot-service": "Below a receipt",
    "email-foot-start": "Along the text",
  },
  notes: [
    {
      id: "way-out",
      title: "The way out",
      text: "One press on the link should do it, without signing in and without a question first. Large mail services ask senders of news for a second way: the header `List-Unsubscribe`, which gives the mail program a button of its own. That belongs to the call that sends the mail.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is code that the page shows.
      code: 'await send({\n  to,\n  subject,\n  html,\n  text,\n  headers: {\n    "List-Unsubscribe": `<${unsubscribe}>`,\n    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",\n  },\n});',
    },
  ],
  props: [
    {
      component: "EmailFoot",
      rows: foot,
      inherits: emailPartNote("table"),
    },
  ],
  variants: {
    axes: {
      kind: ["news", "service"],
      align: ["center", "start"],
    },
  },
  accessibility:
    "Every link has whole words, or a picture whose `alt` has them. The address is text and no picture, so that it can be read out and copied. The text has 14px and the colour of muted text, which `renderEmail` checks against the ground.",
} as const satisfies Item;
