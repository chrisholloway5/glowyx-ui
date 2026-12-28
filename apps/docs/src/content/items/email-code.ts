import type { EmailCodeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { emailPartNote } from "../shared/emails.ts";
import type { PropDocs } from "../types.ts";

const code: PropDocs<EmailCodeOwnProps> = {
  code: { type: "string", description: 'Required. The code, in one piece: "481920".' },
  label: { type: "string", default: '"Your code"', description: "What it is, above it." },
  minutes: { type: "number", description: "How long it holds." },
  note: { type: "ReactNode", description: 'A last word below it: "We never ask you for it."' },
  site: {
    type: "string",
    description:
      'The host of the page that asks for it: "tern.example". The text version then has a line with both, in the form that phones look for in messages.',
  },
  groups: {
    type: "number",
    description:
      "After how many signs there is a little more room. Default 3 for six signs, 4 for eight, and else none.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "28 or 36px." },
  preview: {
    type: '"hidden" | "shown"',
    default: '"hidden"',
    description:
      "Whether a list of emails may show it, as on a phone that is locked. A frame with a preview shows that in any case.",
  },
  space: { type: "number", default: "16", description: "The space below it, in px." },
  labels: {
    type: "Partial<EmailCodeLabels>",
    description: "The words: minutes, for another language.",
  },
};

export default {
  kind: "component",
  id: "email-code",
  title: "Email Code",
  description: "A code in an email that is easy to read, and is copied without spaces.",
  category: "data-display",
  keywords: ["verification code", "one-time code", "otp email", "sign-in code", "2fa"],
  needs: ["email-frame"],
  imports: ["EmailCode", "EmailSection"],
  usage:
    '<EmailSection>\n  <EmailCode code="481920" minutes={10} site="tern.example" />\n</EmailSection>',
  examples: ["email-code-basic", "email-code-letters"],
  exampleTitles: { "email-code-letters": "With letters" },
  notes: [
    {
      id: "copy",
      title: "Spaced, and in one piece",
      text: "The room between the signs is only drawn. A copy of the code has no spaces, so it fits the field. Give it in one piece for that: `481920`, not `481 920`.",
    },
    {
      id: "preview",
      title: "Not in the list of emails",
      text: 'A list of emails shows the first words of an email, on a phone that is locked too. With `preview="hidden"` it finds signs without a width before the code. Leave the code out of the subject as well, and out of the `preview` of the `EmailFrame`.',
    },
    {
      id: "phones",
      title: "What phones fill in",
      text: "With `site`, the text version has the line `@tern.example #481920`. Phones know that form from text messages. Whether they fill in a code from an email is up to them, and we haven't tried it.",
    },
  ],
  props: [{ component: "EmailCode", rows: code, inherits: emailPartNote("table") }],
  variants: {
    axes: {
      size: ["md", "lg"],
      preview: ["hidden", "shown"],
    },
  },
  accessibility:
    "The label comes first. The code is a group whose name has a space between the signs, so a screen reader says them one by one and not as a large number.",
} as const satisfies Item;
