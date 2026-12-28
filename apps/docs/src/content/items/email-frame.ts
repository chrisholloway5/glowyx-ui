import type { EmailFrameOwnProps, EmailSectionOwnProps, EmailTheme } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs } from "../types.ts";

const frame: PropDocs<EmailFrameOwnProps> = {
  title: {
    type: "string",
    description: "What the email is about: the document's title, which screen readers say first.",
  },
  preview: {
    type: "string",
    description:
      "The line that a list of emails shows beside the subject. It isn't seen in the email itself.",
  },
  lang: { type: "string", default: '"en"', description: "The language of the mail." },
  dir: { type: '"ltr" | "rtl"', default: '"ltr"', description: "Which way its text runs." },
  variant: {
    type: '"card" | "plain"',
    default: '"card"',
    description: "A card on a ground, or one ground for all.",
  },
  width: {
    type: "number",
    default: "600",
    description: "How wide it gets, in px. On a narrower screen it takes the room there is.",
  },
  theme: {
    type: "EmailTheme",
    description: "Your colours, corners and font, for what should differ from ours.",
  },
  dark: {
    type: "EmailTheme",
    description:
      "What differs in programs that are dark. Your primary, primaryText, link, radius and font are taken over from theme.",
  },
  mode: {
    type: '"auto" | "light" | "dark"',
    default: '"auto"',
    description:
      "auto is light, and dark where the reader's program is dark and heeds the email's colours for that. On a page it follows the page.",
  },
  foot: {
    type: "ReactNode",
    description: "What stands below the card, on the ground: an EmailFoot.",
  },
  children: { type: "ReactNode", description: "The sections of the mail." },
};

const section: PropDocs<EmailSectionOwnProps> = {
  padding: {
    type: '"none" | "sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The space around what is in it. none is for a picture from edge to edge. Each part brings 16px below itself, so the space at the bottom is less by that.",
  },
  tone: {
    type: '"default" | "muted"',
    default: '"default"',
    description: "muted stands on the colour of the ground.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where its text and pictures stand.",
  },
  children: { type: "ReactNode", description: "The parts of the email that stand in it." },
};

const theme: PropDocs<EmailTheme> = {
  background: {
    type: "string",
    default: '"#eef0f4"',
    description: "The ground around the card, and a muted section.",
  },
  card: { type: "string", default: '"#ffffff"', description: "The card." },
  text: { type: "string", default: '"#0d111b"', description: "The text." },
  muted: { type: "string", default: '"#555b66"', description: "Text that steps back." },
  primary: { type: "string", default: '"#2351de"', description: "The fill of a button." },
  primaryText: { type: "string", default: '"#fafcff"', description: "The words on it." },
  link: { type: "string", description: "Links. Without it they have the colour of primary." },
  border: { type: "string", default: '"#dbdee3"', description: "Fine lines." },
  radius: {
    type: "number",
    default: "12",
    description: "The corners of the card, of buttons and pictures, in px.",
  },
  font: {
    type: "string",
    description:
      "The families, the wanted one first. End in one that every computer has. Default: the one of the reader's system, else Arial.",
  },
};

export default {
  kind: "component",
  id: "email-frame",
  title: "Email Frame",
  description: "The outer page of an email, and the function that writes the HTML to send.",
  category: "layout",
  keywords: [
    "email template",
    "newsletter",
    "transactional email",
    "html email",
    "mail",
    "text version",
  ],
  needs: ["render-email"],
  imports: ["EmailFrame", "EmailSection"],
  usage:
    '<EmailFrame title="Your order is on its way" preview="It arrives on Friday.">\n  <EmailSection>Two loaves of rye are on their way to you.</EmailSection>\n</EmailFrame>',
  examples: [
    "email-frame-basic",
    "email-frame-your-colours",
    "email-frame-plain",
    "email-frame-sent",
  ],
  exampleTitles: {
    "email-frame-your-colours": "Your colours",
    "email-frame-plain": "A letter without a card",
    "email-frame-sent": "What is sent",
  },
  notes: [
    {
      id: "send",
      title: "Send it",
      text: "Gmail and Outlook know no variables, and some programs drop a stylesheet, so an email is never sent as React draws it. `renderEmail` writes a whole document with plain values on every element, and the same email as text. Hand both to whatever sends your mails. It works in a route, a server action, a script or a test. The email is drawn once, without effects and without waiting for data: load that first.",
      code: 'import { EmailFrame, EmailSection, EmailText, renderEmail } from "glowyx-ui";\n\nconst { html, text, problems } = await renderEmail(\n  <EmailFrame title="Your order is on its way" preview="It arrives on Friday.">\n    <EmailSection>\n      <EmailText>Two loaves of rye are on their way to you.</EmailText>\n    </EmailSection>\n  </EmailFrame>,\n);\n\nawait send({ to: "ines@example.com", subject: "Your order is on its way", html, text });',
    },
    {
      id: "problems",
      title: "What would go wrong",
      text: "`problems` has a sentence for each thing that people would meet: an address without its site or with a script in it, a picture without words, a value that Gmail and Outlook don't know, colours that are hard to read by day or by night, news without a way out, an email so long that Gmail cuts it off. In development they stand in the console too. A test of yours can ask that there are none.",
      code: 'it("has nothing that goes wrong in an email", async () => {\n  expect((await renderEmail(<OrderMail order={sample} />)).problems).toEqual([]);\n});',
    },
    {
      id: "tested",
      title: "Where it was tried",
      text: "What is sent was opened in Chromium, Firefox and WebKit, also narrow, dark and with a blocked picture. It is written after what caniemail.com says of mail programs, and none of them has shown it yet. So send an email to yourself, and look at it in the programs that your readers have.",
    },
    {
      id: "strangers",
      title: "Words from strangers",
      text: "A name or a message that somebody typed goes in as text, as everywhere in React: signs of HTML in it stay signs. `renderEmail` leaves out scripts, and links that begin with `javascript:` or `data:`, but it doesn't clean HTML. What you put in with `dangerouslySetInnerHTML` has to be yours, or cleaned before.",
    },
    {
      id: "dark",
      title: "In the dark",
      text: 'With `mode="auto"` the email brings a second set of colours. Programs that heed `prefers-color-scheme`, such as Apple Mail, take it. Gmail doesn\'t: it leaves the email light, or turns its colours in a way of its own. So a logo or a picture has to be good on both grounds.',
    },
    {
      id: "own-parts",
      title: "Parts of your own",
      text: "Write styles on the element and read the colours as below, and `renderEmail` writes them out by day and by night. Lay things out with tables, not with flex or grid, and leave out hooks and context: where emails are written, React often has neither. `data-email-text` says what the text version has in place of an element, and nothing if it is empty.",
      code: '<EmailSection>\n  <p style={{ color: "var(--glowyx-email-text)", margin: "0 0 16px" }}>\n    Your table is kept until 19:30.\n  </p>\n</EmailSection>',
    },
  ],
  props: [
    {
      component: "EmailFrame",
      rows: frame,
      inherits: emailPartNote("div"),
    },
    {
      component: "EmailSection",
      rows: section,
      inherits: emailPartNote("table"),
    },
    { component: "EmailTheme", rows: theme },
  ],
  variants: {
    axes: {
      variant: ["card", "plain"],
      mode: ["light", "dark"],
      width: [480, 600],
    },
  },
  accessibility:
    "The tables that lay it out have the role `presentation`, so a screen reader reads what is in them and no rows or columns. The language, the direction and the title are in the document. Text is 14px or more, and `renderEmail` finds colours with a contrast below 4.5.",
} as const satisfies Item;
