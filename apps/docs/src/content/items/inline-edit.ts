import type {
  InlineEditControlOwnProps,
  InlineEditOwnProps,
  InlineEditPreviewOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const inlineEditProps: PropDocs<InlineEditOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. What the text is, as in a sentence: "title". It names the field and, as "Edit title", the button.',
  },
  value: { type: "string", description: "The saved text, when you keep it yourself." },
  defaultValue: { type: "string", default: '""', description: "The text to begin with." },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the new text once it is saved, and not at every key.",
  },
  onSave: {
    type: "(value: string) => unknown",
    description:
      "Saves the text. While its promise runs, the new text shows with a spinner. If it is rejected, the field opens again with the text and the error's message.",
  },
  editing: {
    type: "boolean",
    description: "Whether the field is open, when you keep that yourself.",
  },
  defaultEditing: {
    type: "boolean",
    default: "false",
    description:
      "Whether the field is open at first. It takes the focus only with autoFocus on InlineEditInput.",
  },
  onEditingChange: {
    type: "(editing: boolean, { reason }) => void",
    description:
      'Called when the field opens or closes. reason is "edit", "save", "blur", "cancel" or "failed".',
  },
  submitOn: {
    type: 'readonly ("enter" | "blur")[]',
    default: '["enter", "blur"]',
    description:
      "What saves beside Ctrl+Enter and Cmd+Enter. With multiline, Enter makes a line. InlineEditActions turns blur off.",
  },
  selectOnEdit: {
    type: "boolean",
    default: "true",
    description:
      "Selects the whole text when the field opens. Otherwise, and after saving failed, the caret is at its end.",
  },
  placeholder: {
    type: "string",
    default: '"Empty"',
    description: "Shown while there is no text, in the field too. Say what to do: Add a title.",
  },
  multiline: { type: "boolean", default: "false", description: "Lets Enter make a new line." },
  validate: {
    type: "(value: string) => string | null | undefined",
    description:
      "Says what is wrong with a text, or gives nothing when it is fine. A wrong one isn't saved.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the button out of use and dims the text.",
  },
  readOnly: { type: "boolean", default: "false", description: "Shows the text alone." },
  size: {
    type: '"sm" | "md" | "lg" | "inherit"',
    default: '"md"',
    description:
      "The size of the text: Input's sizes, or that of the page around it, as in a heading.",
  },
  labels: {
    type: "Partial<InlineEditLabels>",
    description:
      "The words it writes itself: edit (a function of the label), save, cancel, saving, saved, canceled and failed.",
  },
};

const previewProps: PropDocs<InlineEditPreviewOwnProps> = {
  children: {
    type: "(value: string) => ReactNode",
    description:
      "Shows the text in another form, such as a badge or a date. An empty text shows the placeholder.",
  },
};

const controlProps: PropDocs<InlineEditControlOwnProps> = {
  children: {
    type: "({ value, setValue, save, cancel, props }) => ReactNode",
    description:
      "Draws the control. Spread props on what takes the focus: they name it and mark it when it is wrong. save takes a value, or saves what setValue was given last.",
  },
};

export default {
  kind: "component",
  id: "inline-edit",
  title: "Inline Edit",
  description: "Text that turns into a field where it stands, and saves or takes back the change.",
  category: "forms",
  keywords: ["editable", "edit in place", "click to edit", "rename", "editable title"],
  imports: ["InlineEdit"],
  usage:
    'export function PageTitle({ rename }: { rename: (title: string) => Promise<void> }) {\n  return <InlineEdit label="title" defaultValue="Garden plans" onSave={rename} />;\n}',
  clientUsage: true,
  examples: [
    "inline-edit-basic",
    "inline-edit-heading",
    "inline-edit-several-lines",
    "inline-edit-select",
    "inline-edit-saving",
  ],
  exampleTitles: {
    "inline-edit-several-lines": "Several lines, with buttons",
    "inline-edit-select": "A select in place of the field",
    "inline-edit-saving": "A slow server, and a failure",
  },
  notes: [
    {
      id: "parts",
      title: "The parts",
      text: "Without children it is an `InlineEditPreview` and an `InlineEditInput`. Write them yourself to change one: `render` on the preview makes the text a heading, a function in it shows a badge or a date, `InlineEditControl` holds any other control, and `InlineEditActions` adds a tick and a cross.",
      code: '<InlineEdit label="title" size="inherit" className="font-semibold text-2xl">\n  <InlineEditPreview render={<h1 />} />\n  <InlineEditInput />\n</InlineEdit>',
    },
    {
      id: "leaving",
      title: "What leaving the field does",
      text: "It saves, because losing a text by a click beside it is what people complain about most. With `InlineEditActions` it does nothing, and the field stays open until somebody chooses. `submitOn` leaves saving to the keys alone.",
    },
    {
      id: "saving",
      title: "Saving and failing",
      text: "Give `onSave` a function that returns a promise. The new text shows at once. When the promise is rejected, the field opens again with what was typed, and shows the error's `message`: throw one that people understand. Without a message, `labels.failed` stands there.",
    },
    {
      id: "from-a-menu",
      title: "Opening it from a menu",
      text: "Set `editing` in the item's `onClick`, and pass `finalFocus={false}` to the menu's content. Otherwise the menu gives the focus back to its button, and the field closes again.",
    },
  ],
  props: [
    { component: "InlineEdit", rows: inlineEditProps, inherits: partsNote },
    { component: "InlineEditPreview", rows: previewProps },
    { component: "InlineEditControl", rows: controlProps },
  ],
  size: {
    limit: 4_100,
    why: "Seven parts, and what has to go right between them: saving that takes time or fails, where the focus goes, and a field that covers its text to the letter.",
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg", "inherit"],
      lines: ["one", "several"],
      actions: ["none", "buttons"],
      state: ["preview", "empty", "editing", "disabled"],
    },
    except: [
      {
        when: { actions: ["buttons"], state: ["preview", "empty", "disabled"] },
        why: "The buttons are there only while the field is open.",
      },
      {
        when: { lines: ["several"], state: ["empty"] },
        why: "Without a text there are no lines to tell apart.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter", action: "Saves. With multiline it makes a new line." },
    { keys: "Ctrl + Enter / Cmd + Enter", action: "Saves, also with multiline." },
    { keys: "Escape", action: "Takes the change back. A dialog around it stays open." },
  ],
  accessibility:
    'The text itself isn\'t a button, so a heading stays a heading. Beside it stands a real button, named after your label: "Edit title". It shows on hover and with the focus, always on touch screens, and is always there for screen readers. After saving or cancelling the focus goes back to it, but not when people have left the field for something else. Saved, failed and taken back are read aloud, and an error belongs to the field as its description.',
  motion:
    "The fill and the pencil fade in over 150 ms, at once with reduced motion. A spinner turns when saving takes longer than 200 ms; with reduced motion it stands still.",
  variables: [
    {
      name: "--glowyx-inline-edit-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the text under the pointer, and of the field in its place.",
      part: ["inline-edit-preview", "inline-edit-field"],
    },
  ],
} as const satisfies Item;
