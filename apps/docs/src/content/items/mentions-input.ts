import type { MentionsInputOwnProps, MentionsInputTrigger } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<MentionsInputOwnProps> = {
  triggers: {
    type: "readonly MentionsInputTrigger[]",
    description: "Required. The signs, and what each of them offers.",
  },
  value: {
    type: "string",
    description:
      "The stored text, when you keep it yourself. A mention stands in it as @[Ada](user:12).",
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The stored text at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string, { mentions, text, reason, event }) => void",
    description:
      'Called at each change with the text to store. mentions has the trigger, id and label of each, text is what people see, and reason is "input-change" or "item-press".',
  },
  autoGrow: {
    type: "boolean",
    default: "true",
    description: "Grows with its text, up to maxRows. Without it, people can drag its lower edge.",
  },
  rows: { type: "number", default: "3", description: "How many lines it shows without text." },
  maxRows: {
    type: "number",
    default: "12",
    description: "The most lines before it scrolls, while it grows.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text, the room around it, and the rows of the list.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "Partial<MentionsInputLabels>",
    description:
      "The words it says itself: opened and results, functions of how many there are and the list's label, and loading, empty, error and retry.",
  },
  className: {
    type: "string",
    description: "Classes of the frame. All other props, ref too, go to the textarea.",
  },
  style: { type: "CSSProperties", description: "Styles of the frame." },
};

const triggerProps: PropDocs<MentionsInputTrigger> = {
  char: { type: "string", description: 'Required. The sign that opens the list, such as "@".' },
  items: {
    type: "readonly Item[]",
    description:
      "What to choose from: an id and a label, and if you like a description, an icon, keywords and disabled. The best match comes first.",
  },
  load: {
    type: "({ query, signal }) => Promise<readonly Item[]>",
    description:
      "Asks a server instead, after a pause in the typing. Its answer is shown as it comes, and kept.",
  },
  insert: {
    type: "(item: Item) => string",
    description:
      "Gives plain text instead of a mention, for a command, an emoji or a variable. An empty text only takes out what was typed.",
  },
  onItemClick: {
    type: "(item: Item) => void",
    description: "Called with the item that was chosen, after the text has changed.",
  },
  renderItem: {
    type: "(item: Item, query: string) => ReactNode",
    description:
      "Draws what stands in a row. Without it: the icon, the name with the letters that match, and the description.",
  },
  label: {
    type: "string",
    default: '"Suggestions"',
    description: 'The name of the list for screen readers, such as "People".',
  },
  at: {
    type: '"start" | "word"',
    default: '"start" for a slash, else "word"',
    description:
      "Whether the sign counts only as the first letter of the text, or wherever a word begins.",
  },
  minLength: {
    type: "number",
    default: "0",
    description: "How many letters it takes behind the sign to open the list.",
  },
  limit: { type: "number", default: "50", description: "The most items to show." },
  itemToStringLabel: {
    type: "(item: Item) => string",
    default: "the item's label",
    description: "The name of an item, which is searched, shown and stored.",
  },
  itemToStringValue: {
    type: "(item: Item) => string",
    default: "the item's id",
    description: "The id that is stored.",
  },
};

export default {
  kind: "component",
  id: "mentions-input",
  title: "Mentions Input",
  description: "A text area that suggests people, topics or commands after @, # or /.",
  category: "forms",
  keywords: [
    "mentions",
    "at mention",
    "tag people",
    "hashtag",
    "slash commands",
    "comment box",
    "template variables",
  ],
  imports: ["Field", "FieldLabel", "MentionsInput"],
  usage:
    'const people = [\n  { id: "user:12", label: "Ada Moreau" },\n  { id: "user:13", label: "Jonas Keller" },\n];\n\nexport function CommentField() {\n  return (\n    <Field name="comment">\n      <FieldLabel>Comment</FieldLabel>\n      <MentionsInput triggers={[{ char: "@", label: "People", items: people }]} />\n    </Field>\n  );\n}',
  examples: [
    "mentions-input-basic",
    "mentions-input-several",
    "mentions-input-remote",
    "mentions-input-show",
    "mentions-input-variables",
  ],
  exampleTitles: {
    "mentions-input-several": "People, topics and commands",
    "mentions-input-remote": "Names from a server",
    "mentions-input-show": "The text on a page",
    "mentions-input-variables": "Variables in a template",
  },
  notes: [
    {
      id: "value",
      title: "What it gives",
      text: "The value is plain text, so any column holds it, and a mention stands in it as `@[Ada](user:12)`. People only see `@Ada`. A form sends the same text under the field's name. `MentionText` shows it on a page, and `parseMentions` reads it, on a server too.",
      code: 'onValueChange={(value, { mentions, text }) => {\n  // value    "Thanks @[Ada](user:12)"\n  // text     "Thanks @Ada"\n  // mentions [{ trigger: "@", id: "user:12", label: "Ada" }]\n}}',
    },
    {
      id: "changes",
      title: "What happens to a mention",
      text: "Text before and after it can be changed freely. A change within the name makes it plain text again. Backspace right after it, or Delete right before it, takes out the whole. Copied elsewhere, a mention is only its name. Pasted into a field like this, it is a mention again.",
    },
    {
      id: "opens",
      title: "When the list opens",
      text: "The sign has to begin a word, so `ada@example.org` opens nothing. Names with spaces can be typed out. Once nothing fits and somebody writes on, the list closes and leaves them alone. After Escape it stays closed for that word.",
    },
    {
      id: "plain",
      title: "Commands and variables",
      text: "With `insert` a trigger puts in plain text instead of a mention, such as `{customer.name}` in a template. A choice within the brackets of such a sign takes the place of all that stands in them. For a command that only acts, give back an empty text and do the work in `onItemClick`.",
      code: '{\n  char: "/",\n  label: "Commands",\n  items: commands,\n  insert: () => "",\n  onItemClick: ({ id }) => run(id),\n}',
    },
  ],
  props: [
    {
      component: "MentionsInput",
      rows: ownProps,
      inherits: {
        text: "Also takes any attribute of a textarea but cols and wrap. More in",
        label: "MDN's page on textarea",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/textarea",
      },
    },
    { component: "MentionsInputTrigger", rows: triggerProps },
  ],
  // The open list is in the examples: only the field with the focus has one.
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      state: ["filled", "empty", "invalid", "disabled", "read-only"],
    },
  },
  keyboard: [
    { keys: "Up / Down", action: "Go through the list while it is open, and round at its ends." },
    { keys: "Home / End", action: "Go to the first and the last item." },
    {
      keys: "Enter or Tab",
      action:
        "Takes the item. While the list is closed, they do what they always do, and so does Tab when the focus has only just come.",
    },
    { keys: "Escape", action: "Closes the list and leaves the text." },
    { keys: "Backspace", action: "Right after a mention: takes out the whole of it." },
    {
      keys: "Ctrl or Cmd + Z",
      action: "Takes back the last change, with the mentions as they were.",
    },
  ],
  accessibility:
    "The focus stays in the text box, which keeps its role: some screen readers take a combobox for a single line. While the list is open the text box names the list and the item that is meant. That it opened, and how many items fit, is read out. While a word is still being composed, as in Japanese or on a phone, the list goes along with it, but Enter and the arrow keys belong to the composing. A mention has a line below it as well as a tint, so that it shows in forced colours too. Screen readers read its name as part of the text.",
  motion:
    "The list fades in and grows a little over 150 ms. With reduced motion it is there at once. The field grows by whole lines without an animation.",
  size: {
    limit: 6900,
    why: "The text box, the mentions painted behind it, the keys, the clipboard and the list depend on each other.",
  },
  variables: [
    {
      name: "--glowyx-mentions-input-list-height",
      default: "18rem",
      description: "The most height of the list of names before it scrolls.",
      part: "mentions-input-options",
    },
    {
      name: "--glowyx-mentions-input-list-width",
      default: "18rem",
      description: "How wide the list of names is, but on a phone.",
      part: "mentions-input-list",
    },
  ],
} as const satisfies Item;
