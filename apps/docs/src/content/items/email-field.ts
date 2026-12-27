import type { EmailFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const emailFieldProps: PropDocs<EmailFieldOwnProps> = {
  value: { type: "string", description: "The text, when you control it." },
  defaultValue: {
    type: "string",
    description: "The text at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string, details: { reason, event }) => void",
    description:
      'Runs with the text at every change. reason is "input", "clean", "suggestion" or "completion".',
  },
  domains: {
    type: "string[]",
    description:
      "The domains that are suggested and completed, the likeliest first. Default: allowedDomains, or else twenty large providers.",
  },
  suggest: {
    type: "boolean",
    default: "true",
    description: "Whether a mistyped domain is noticed after leaving the field.",
  },
  complete: {
    type: "boolean",
    default: "false",
    description: "Whether domains are listed while somebody types behind the @.",
  },
  allowedDomains: {
    type: "string[]",
    description:
      "Only addresses at these domains are right, and the error names them. A subdomain counts as another domain.",
  },
  blockedDomains: {
    type: "string[]",
    description: "Addresses at these domains are wrong, such as those of throw-away mailboxes.",
  },
  suggestionText: {
    type: "(email: ReactNode) => ReactNode",
    default: "(email) => <>Did you mean {email}?</>",
    description: "The words around the suggestion. email is the button that takes it.",
  },
  reserveLine: {
    type: "boolean",
    default: "false",
    description: "Keeps room for the suggestion, so that nothing below moves when it comes.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "{ invalid, notAllowed, blocked, use, keep, completions }",
    description:
      'The words, for another language. All but invalid are functions of what they name. Defaults: "Enter an address like name@example.com", "Use an address at example.com", "Addresses at example.com can\'t be used here", "Use ada@example.com", "Keep ada@exmaple.com", "5 suggestions".',
  },
  className: {
    type: "string",
    description: "Styles the box around the input and the suggestion.",
  },
};

export default {
  kind: "component",
  id: "email-field",
  title: "Email Field",
  description: "An e-mail input that notices a mistyped provider and offers the right one.",
  category: "forms",
  keywords: [
    "email input",
    "did you mean",
    "typo",
    "mailcheck",
    "suggestEmail",
    "sign up",
    "newsletter",
    "validation",
  ],
  imports: ["EmailField", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function SignUpEmail() {\n  return (\n    <Field name="email">\n      <FieldLabel>Email</FieldLabel>\n      <EmailField required />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "email-field-basic",
    "email-field-complete",
    "email-field-company",
    "email-field-form",
  ],
  picture: { example: "email-field-complete", type: "ada@" },
  exampleTitles: {
    "email-field-complete": "Domains behind the @",
    "email-field-company": "Only one company",
    "email-field-form": "With an error from the server",
  },
  notes: [
    {
      id: "suggestion",
      title: "Only a question",
      text: "A mistyped address is the one error that a server can't see: the mail just never arrives. So the field asks. It never changes the text by itself and never holds the form back, and once refused it doesn't ask again for that text. A domain has to be very close to a known one, and real ones such as mail.com, gmx.at and yahoo.ca are left alone.",
    },
    {
      id: "cleaning",
      title: "What it cleans",
      text: "`Ada <ada@example.com>`, `mailto:ada@example.com` and spaces at the ends become the address alone: at once when pasted, and otherwise on leaving the field or with Enter. Capitals before the @ stay, since they may count.",
    },
    {
      id: "check",
      title: "What it takes for an address",
      text: 'One @ with something on both sides, and a dot behind it. Stricter patterns refuse addresses that get their mail. That goes for `type="email"` too, which knows no accents, so the input is a text field with the e-mail keyboard. The error is a custom one: show it with an empty `FieldError`, or with `match="customError"`. Whether an address exists only a mail to it can tell.',
    },
    {
      id: "logic",
      title: "The logic alone",
      text: "`suggestEmail` works without the field, on a server too: for a list that somebody imports, or behind an input of your own. It gives `null` when nothing seems wrong.",
      code: 'suggestEmail("ada@gmial.com"); // "ada@gmail.com"\nsuggestEmail("ada@exmaple.org", ["example.org"]); // "ada@example.org"',
    },
    {
      id: "several",
      title: "Several addresses",
      text: "For a list of people take a `TagsInput` with `validate`: it splits what is pasted, and marks the one that is wrong.",
    },
  ],
  props: [
    {
      component: "EmailField",
      rows: emailFieldProps,
      inherits: {
        text: "Every other prop but type goes to the input, and so does ref. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      help: ["none", "suggestion", "completion"],
      state: ["default", "suggesting", "invalid", "disabled"],
    },
    except: [
      {
        when: { help: ["none"], state: ["suggesting"] },
        why: "Without help there is nothing to suggest.",
      },
      {
        when: { help: ["suggestion"], state: ["default", "invalid", "disabled"] },
        why: "The suggestion shows only once an address looks mistyped.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Leaves the input. From there the next stops are the suggestion and its cross.",
    },
    { keys: "Enter or Space", action: "On the suggestion, takes it. On the cross, refuses it." },
    { keys: "ArrowDown and ArrowUp", action: "With complete, go through the domains." },
    { keys: "Enter", action: "Takes the marked domain, or else sends the form." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    'The suggestion is a sentence whose address is a button, named "Use ada@example.com". It is spoken politely after the field is left, never while somebody types. Taking or refusing it leads back into the input. Autofill, the e-mail keyboard of phones and password managers work through autocomplete="email". Spelling and automatic capitals are off.',
  motion: "The suggestion fades in within 0.2 seconds. With reduced motion it is there at once.",
  size: {
    limit: 3300,
    why: "Finding the domain that was meant, cleaning, the check, the question and the list are each a part of this one field.",
  },
} as const satisfies Item;
