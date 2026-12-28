import type {
  EmailHeadingOwnProps,
  EmailLinkOwnProps,
  EmailListOwnProps,
  EmailTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs, PropRow } from "../types.ts";

const space: PropRow = {
  type: "number",
  default: "16",
  description: "The space below it, in px.",
};
const align: PropRow = {
  type: '"start" | "center" | "end"',
  description: "Where it stands. Default: as the section around it.",
};
const size: PropRow = {
  type: '"sm" | "md" | "lg"',
  default: '"md"',
  description: "14, 16 or 18px.",
};

const heading: PropDocs<EmailHeadingOwnProps> = {
  level: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "1",
    description:
      "Which heading it is, for whoever has the email read out. An email has one of level 1.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    description: "16, 18 or 24px. Default: lg for level 1, md for level 2, else sm.",
  },
  space,
  align,
};

const text: PropDocs<EmailTextOwnProps> = {
  size,
  tone: { type: '"default" | "muted"', default: '"default"', description: "muted steps back." },
  space,
  align,
};

const link: PropDocs<EmailLinkOwnProps> = {
  href: {
    type: "string",
    description: "Where it leads: a whole address, with https:// and your site.",
  },
  plain: {
    type: "boolean",
    default: "false",
    description:
      "Looks like the text around it, without a line. For a title or a logo: a link among other words has to be seen.",
  },
};

const list: PropDocs<EmailListOwnProps> = {
  items: {
    type: "readonly ReactNode[]",
    description: "What it lists. A paragraph or a link may be one, a table not.",
  },
  ordered: { type: "boolean", default: "false", description: "With numbers, for steps." },
  size,
  space,
  align,
};

export default {
  kind: "component",
  id: "email-text",
  title: "Email Text",
  description: "Headings, paragraphs, links and lists for an email, and a line between two parts.",
  category: "typography",
  keywords: ["email heading", "email paragraph", "email link", "email list", "newsletter text"],
  needs: ["email-frame"],
  imports: ["EmailHeading", "EmailLink", "EmailSection", "EmailText"],
  usage:
    '<EmailSection>\n  <EmailHeading>Your table is booked</EmailHeading>\n  <EmailText>\n    Friday at 19:30, for four. <EmailLink href="https://tern.example/b/81">Change it</EmailLink>\n  </EmailText>\n</EmailSection>',
  examples: ["email-text-basic", "email-text-steps", "email-text-right-to-left"],
  exampleTitles: { "email-text-right-to-left": "From right to left" },
  notes: [
    {
      id: "frame",
      title: "Inside an Email Frame",
      text: "The colours, the font and the corners come from the `EmailFrame` around them. Each part says them all again on its own element, since many programs let nothing through a table. `renderEmail` writes what is sent.",
    },
    {
      id: "links",
      title: "Whole addresses",
      text: "An email is read far from your site, so an address begins with `https://` and your host. `renderEmail` finds those that don't. In the text version the address stands behind the words: `Change it (https://tern.example/b/81)`.",
    },
  ],
  props: [
    {
      component: "EmailHeading",
      rows: heading,
      inherits: emailPartNote("Heading_Elements", "heading from h1 to h6"),
    },
    {
      component: "EmailText",
      rows: text,
      inherits: emailPartNote("p"),
    },
    {
      component: "EmailLink",
      rows: link,
      inherits: emailPartNote("a", "link"),
    },
    {
      component: "EmailList",
      rows: list,
      inherits: emailPartNote("ul", "ul, or an ol with ordered"),
    },
    {
      component: "EmailDivider",
      rows: {
        space: {
          type: "number",
          default: "16",
          description: "The space above it and below it, in px.",
        },
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["default", "muted"],
    },
  },
  accessibility:
    "Real headings, paragraphs and lists, so a screen reader can jump between them. Links are underlined, so that colour isn't the only sign, and `plain` is for those that stand alone. The smallest text has 14px.",
} as const satisfies Item;
