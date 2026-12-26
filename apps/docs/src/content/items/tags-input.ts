import type { TagsInputOwnProps, TagsInputTagOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<TagsInputOwnProps> = {
  value: {
    type: "string[]",
    description: "The tags, when you control them. Also those that validate refuses.",
  },
  defaultValue: {
    type: "string[]",
    default: "[]",
    description: "The tags at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string[], details: { reason, event }) => void",
    description: 'Runs with all the tags. reason is "add", "edit", "remove" or "clear".',
  },
  onInputValueChange: {
    type: "(text: string) => void",
    description: "Runs with the text that isn't a tag yet, for suggestions from a server.",
  },
  separators: {
    type: "string[]",
    default: '[",", "Enter"]',
    description:
      'What ends a tag: characters, and the keys "Enter" and "Tab". A pasted text is split at these characters, at tabs and at line breaks, and with a comma among them at semicolons too.',
  },
  addOnBlur: {
    type: "boolean",
    default: "true",
    description:
      "Makes a tag of the text that is left when the focus leaves the field. Before the form is sent that happens in any case.",
  },
  addOnPaste: {
    type: "boolean",
    default: "true",
    description: "Makes tags of a pasted list at once.",
  },
  validate: {
    type: "(tag: string, others: string[]) => string | null | undefined",
    description:
      "Says what is wrong with a tag, and nothing when it is right. A wrong one stays, marked, and the form isn't sent until it is mended or removed.",
  },
  normalize: {
    type: "(text: string) => string",
    description:
      "Tidies a text before it becomes a tag. An empty one is left out. Default: trims it.",
  },
  duplicates: {
    type: '"flash" | "ignore" | "allow"',
    default: '"flash"',
    description:
      "What happens to a tag that is there already, in small or capital letters: the first one lights up, nothing is seen, or it is added all the same.",
  },
  max: {
    type: "number",
    description:
      "At most so many. Then nothing more can be typed, and what a paste brought beyond it is marked.",
  },
  suggestions: {
    type: "string[]",
    description:
      "Shows those that fit the text in a list while typing. Any other text is still taken. Pass [] while they are loading.",
  },
  editable: {
    type: "boolean",
    default: "true",
    description: "Whether a tag can be changed in its place.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that removes all tags.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of one row, as Input's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  name: {
    type: "string",
    description:
      "The name in the form's data, which has one entry for each tag. The name of a Field comes first.",
  },
  labels: {
    type: "{ remove, edit, clear, hint, added, removed, cleared, duplicate, invalid, full, tooMany }",
    description:
      'The words, for another language. Those about a tag are functions of it. Defaults: "Remove Berlin", "Edit Berlin", "Remove all", "Enter edits, Delete removes", "Berlin added", "Berlin removed", "All tags removed", "Berlin is there already", "Berlin: the reason", "5 of 5", "At most 5".',
  },
  className: { type: "string", description: "Styles the frame around the tags and the text box." },
  children: {
    type: "(tag: string, state: { index, error, disabled, readOnly }) => ReactNode",
    description: "Draws a tag: return a TagsInputTag with what you want in it.",
  },
};

const tagProps: PropDocs<TagsInputTagOwnProps> = {
  icon: {
    type: "ReactNode",
    description: "Before the text, such as an avatar. It is hidden from screen readers.",
  },
  tone: {
    type: '"default" | "primary"',
    default: '"default"',
    description: "primary tints one that stands out from the rest.",
  },
  children: {
    type: "ReactNode",
    description:
      "What is shown instead of the tag's own text. Keep to text: it stands in a button.",
  },
};

export default {
  kind: "component",
  id: "tags-input",
  title: "Tags Input",
  description: "Turns typed or pasted words into tags: labels, keywords, e-mail addresses.",
  category: "forms",
  keywords: ["tag input", "chips", "tokens", "keywords", "recipients", "paste a list", "labels"],
  imports: ["Field", "FieldLabel", "TagsInput"],
  usage:
    'export function Keywords() {\n  return (\n    <Field name="keywords">\n      <FieldLabel>Keywords</FieldLabel>\n      <TagsInput />\n    </Field>\n  );\n}',
  examples: [
    "tags-input-basic",
    "tags-input-emails",
    "tags-input-suggestions",
    "tags-input-limit",
    "tags-input-in-a-form",
  ],
  exampleTitles: {
    "tags-input-emails": "E-mail addresses",
    "tags-input-limit": "At most five",
    "tags-input-in-a-form": "In a form",
  },
  notes: [
    {
      id: "which",
      title: "Tags Input or Combobox",
      text: "Here any text can be a tag, with or without `suggestions`. When only the entries of a list are right, take a Combobox with `multiple`.",
    },
    {
      id: "left-over",
      title: "Nothing typed is lost",
      text: "People press Save with a last word still in the box. It becomes a tag when the focus leaves the field, and in any case before the form is sent.",
    },
    {
      id: "wrong",
      title: "Wrong tags stay",
      text: "What `validate` refuses isn't thrown away, since half of a pasted list would be gone without a word. It stays as a dashed red tag with its reason as a tooltip and for screen readers. The value holds it too. In a `Form` the field is wrong until it is mended or removed, and an empty `FieldError` says which tag and why.",
      code: '<TagsInput\n  validate={(tag) => (tag.includes("@") ? null : "No @ in it")}\n/>',
    },
    {
      id: "form",
      title: "What the form gets",
      text: 'One entry for each tag, all under one name: `formData.getAll("keywords")`. The `validate` of the Field and `onFormSubmit` get all of them as one text with commas.',
    },
    {
      id: "own",
      title: "Tags of your own",
      text: "Pass a function as the children to put an avatar before the text or to tint some of the tags. Return a `TagsInputTag`: it brings the button, the focus and the editing.",
      code: '<TagsInput>\n  {(tag) => <TagsInputTag tone={tag.endsWith("@ours.example") ? "primary" : "default"} />}\n</TagsInput>',
    },
    {
      id: "remote",
      title: "Suggestions from a server",
      text: "Listen to `onInputValueChange`, ask the server after a pause, and pass what it says as `suggestions`. Start with `[]` and not with undefined: the box is another one with suggestions, and changing it would lose the focus.",
    },
  ],
  props: [
    {
      component: "TagsInput",
      rows: ownProps,
      inherits: {
        text: "Every other prop goes to the text box, and so does ref. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
    { component: "TagsInputTag", rows: tagProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      state: ["default", "empty", "invalid tag", "full", "disabled", "read-only"],
    },
  },
  keyboard: [
    {
      keys: "Enter or ,",
      action: "Makes a tag of the text. In an empty box, Enter sends the form.",
    },
    {
      keys: "Backspace",
      action: "In an empty box, marks the last tag. Pressed again, removes it.",
    },
    { keys: "ArrowLeft and ArrowRight", action: "Go through the tags and back into the box." },
    { keys: "Home and End", action: "On a tag, go to the first one and into the box." },
    {
      keys: "Enter or Space",
      action: "On a tag, edits it. Enter keeps the change, Escape drops it.",
    },
    { keys: "Delete or Backspace", action: "On a tag, removes it and goes to the next." },
    { keys: "ArrowDown and ArrowUp", action: "With suggestions, go through the list." },
  ],
  accessibility:
    "The tags are a list with the field's name, and the whole field is one stop of the Tab key. Each tag has a button to remove it, named for it, with room for a finger. A screen reader hears what was added, removed, refused or there already, and when no more fit in. After removing one the focus goes to the next, then into the box, never to the top of the page. A wrong tag has a dashed line beside the red, and its reason as its description.",
  motion:
    "A tag that is there already lights up for 0.7 seconds and fades. With reduced motion the ring comes and goes without the fade.",
  size: {
    limit: 5600,
    why: "Typing, pasting, editing in place, the keys between tags, what is said aloud, suggestions and the link to a form are each a part of this one field.",
  },
  variables: [
    {
      name: "--glowyx-tags-input-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of the field.",
    },
  ],
} as const satisfies Item;
