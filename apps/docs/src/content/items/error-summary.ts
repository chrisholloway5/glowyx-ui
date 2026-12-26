import type { ErrorSummaryListOwnProps, ErrorSummaryOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const summaryProps: PropDocs<ErrorSummaryOwnProps> = {
  variant: {
    type: '"soft" | "outline" | "plain"',
    default: '"soft"',
    description: "How it stands out: with a fill, with a border only, or with neither.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The space inside and the size of the title.",
  },
  title: {
    type: "ReactNode | ((count: number) => ReactNode)",
    default: '"Check this answer" or "Check these answers"',
    description: "The title, or a function that gets the number of errors.",
  },
  errors: {
    type: "readonly { message: string; name?: string; label?: string; href?: string }[]",
    description:
      "Messages of your own, such as a server's. One with the name of a control links to it and replaces what its Field says. The others come first.",
  },
  focus: {
    type: '"summary" | "field" | "none"',
    default: '"summary"',
    description:
      "What gets the focus after a submit with errors: the summary, the first wrong field, or nothing. With none, a Form still focuses the first wrong field itself.",
  },
  live: {
    type: "boolean",
    default: "true",
    description:
      "Takes an entry away as soon as its field is right. false keeps all of them until the next submit.",
  },
  max: { type: "number", description: "The most entries to show. Without it, all are shown." },
  moreLabel: {
    type: "(count: number) => ReactNode",
    default: '"And 3 more"',
    description: "Says how many errors max leaves out.",
  },
  renderMessage: {
    type: "(entry: ErrorSummaryEntry) => ReactNode",
    default: '"Email: Enter an address"',
    description: "Writes an entry from its label and its message.",
  },
  form: { type: "string", description: "The id of the form, for a summary outside it." },
};

const listProps: PropDocs<ErrorSummaryListOwnProps> = {
  children: {
    type: "(entry: ErrorSummaryEntry, link: ErrorSummaryLinkProps | undefined) => ReactNode",
    description:
      "Draws each entry yourself. Spread link on an <a>; it is undefined for an entry that leads nowhere.",
  },
};

export default {
  kind: "component",
  id: "error-summary",
  title: "Error Summary",
  description: "Lists what is wrong with a form after a submit, with a link to each field.",
  category: "forms",
  keywords: [
    "form errors",
    "validation summary",
    "error list",
    "invalid fields",
    "server errors",
    "accessible form",
  ],
  imports: ["Button", "ErrorSummary", "Field", "FieldError", "FieldLabel", "Form", "Input"],
  usage:
    'export function NewsletterForm() {\n  return (\n    <Form>\n      <ErrorSummary />\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldError />\n      </Field>\n      <Button type="submit">Subscribe</Button>\n    </Form>\n  );\n}',
  examples: [
    "error-summary-basic",
    "error-summary-server",
    "error-summary-collapsed",
    "error-summary-several-pages",
  ],
  exampleTitles: {
    "error-summary-basic": "At the top of a form",
    "error-summary-server": "Errors from a server",
    "error-summary-collapsed": "A field in a closed section",
    "error-summary-several-pages": "A form of several pages",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "Use it for forms that are longer than the screen, or that have several fields. In a form with one or two, the message beside the field is enough. Keep the `FieldError` of each field in any case: the summary says where to look, and the message has to be there when somebody arrives.",
    },
    {
      id: "finds",
      title: "How it finds the errors",
      text: 'Put `ErrorSummary` in a `Form`, and after a submit it lists every wrong `Field`, with the text of its `FieldLabel` and its `FieldError`. It is empty until then. It can\'t see controls without a `Field`: name those in `errors`. A checkbox on its own is listed by its message alone, so write one that is clear without the label, such as "Accept the terms".',
    },
    {
      id: "server",
      title: "Errors from a server",
      text: "`errors` is a list, unlike the `errors` of `Form`, which is an object by name. Pass the errors of fields to both if the message should stand beside the field too. An error without a `name` stays for as long as it is in the list; one with a `name` goes when somebody changes that field. Several with the same `name` become one entry. The same errors again, in a new array, take the focus again.",
      code: '<Form errors={{ email: "This address is taken" }}>\n  <ErrorSummary errors={[{ message: "Your session has ended. Sign in again." }]} />\n</Form>',
    },
    {
      id: "header",
      title: "Under a sticky header",
      text: "A link moves its field to the middle of the screen, where no header covers it. The summary itself keeps 6rem from the edge; if your header is higher, pass a class such as `scroll-mt-32`.",
    },
  ],
  props: [
    { component: "ErrorSummary", rows: summaryProps, inherits: partsNote },
    { component: "ErrorSummaryList", rows: listProps },
  ],
  size: {
    limit: 4300,
    why: "It finds the fields in error, their labels and their messages in any form, opens what hides one, and moves the focus there: all of that is one job.",
  },
  picture: { press: "Send order" },
  variants: {
    axes: {
      variant: ["soft", "outline", "plain"],
      size: ["sm", "md"],
      errors: ["one", "several", "many"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes from the summary to its first link, and on through the others." },
    {
      keys: "Enter",
      action: "On a link, moves to its field and opens the section or tab that hides it.",
    },
  ],
  accessibility:
    "After a submit with errors the focus goes to the summary, a group named by its title, so a screen reader reads the title and the list follows. The links are real links to the ids of the controls. In a group of options, a link goes to the option that Tab would go to. An icon stands beside the colour.",
  variables: [
    {
      name: "--glowyx-error-summary-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-error-summary-pad",
      default: "1rem",
      description: "The space inside the frame.",
    },
  ],
} as const satisfies Item;
