import type { ResizableTextareaOwnProps, ResizableTextareaProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ResizableTextareaOwnProps> = {
  minRows: {
    type: "number",
    default: "3",
    description: "The fewest lines it shows, and how many it begins with.",
  },
  maxRows: {
    type: "number",
    default: "20",
    description:
      "The most lines it shows before the text scrolls. It never gets higher than 80% of the window either.",
  },
  rows: {
    type: "number | null",
    description:
      "How many lines it shows, when you keep that yourself. null leaves it to minRows, or with autoGrow to the text.",
  },
  defaultRows: {
    type: "number | null",
    default: "null",
    description: "How many lines it shows at first. null is minRows, or what the text needs.",
  },
  onRowsChange: {
    type: "(rows: number | null, { reason, event }) => void",
    description:
      'Called when somebody changes the height. reason is "drag", "keyboard" or "reset". After a reset rows is null, or the defaultRows of a field that doesn\'t grow.',
  },
  resize: {
    type: '"vertical" | "none"',
    default: '"vertical"',
    description: "Whether it has a handle.",
  },
  autoGrow: {
    type: "boolean",
    default: "false",
    description: "Grows with its text up to maxRows, until somebody uses the handle.",
  },
  toolbar: {
    type: "ReactNode",
    description: "Stands inside the frame above the text: a row of buttons.",
  },
  footer: {
    type: "ReactNode",
    description: "Stands inside the frame below the text: a count, a button that sends.",
  },
  handleLabel: {
    type: "string",
    default: '"Resize"',
    description: "The name of the handle for screen readers.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the room around it, as Input's.",
  },
  variant: fieldVariantRow,
  className: {
    type: "string",
    description: "Classes of the frame. All other props, ref too, go to the textarea.",
  },
  style: { type: "CSSProperties", description: "Styles of the frame." },
};

const textareaProps = {
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new text as the user types.",
  },
} satisfies Partial<PropDocs<ResizableTextareaProps>>;

export default {
  kind: "component",
  id: "resizable-textarea",
  title: "Resizable Textarea",
  description: "A text area with a handle that also works by finger and by keys, and row limits.",
  category: "forms",
  keywords: ["autosize", "auto grow", "resize handle", "multiline", "comment box", "text area"],
  imports: ["Field", "FieldLabel", "ResizableTextarea"],
  usage:
    "export function MessageField() {\n  return (\n    <Field>\n      <FieldLabel>Message</FieldLabel>\n      <ResizableTextarea minRows={3} maxRows={12} />\n    </Field>\n  );\n}",
  examples: [
    "resizable-textarea-basic",
    "resizable-textarea-grows",
    "resizable-textarea-footer",
    "resizable-textarea-toolbar",
    "resizable-textarea-remembered",
  ],
  exampleTitles: {
    "resizable-textarea-grows": "Grows with its text",
    "resizable-textarea-footer": "A count and a button",
    "resizable-textarea-toolbar": "Buttons above the text",
    "resizable-textarea-remembered": "Remembers its height",
  },
  notes: [
    {
      id: "when",
      title: "When to take it",
      text: "`Textarea` has the browser's own grip. That one is small, can't be used with keys, and doesn't exist on iPhones. Take this one where people write longer texts, and `Textarea` for a line or two.",
    },
    {
      id: "rows",
      title: "Lines, not pixels",
      text: "Its height is a number of lines. So it stays right when the text gets larger, and you can store it: keep `rows` yourself, as the example that remembers it does.",
    },
    {
      id: "grow",
      title: "Growing and dragging together",
      text: "With `autoGrow` it is as high as its text, between `minRows` and `maxRows`. Once somebody uses the handle, their height counts. A double click on the handle, or Enter while it has the focus, gives the height back to the text.",
      code: "<ResizableTextarea autoGrow minRows={2} maxRows={8} />",
    },
  ],
  props: [
    {
      component: "ResizableTextarea",
      rows: { ...ownProps, ...textareaProps },
      inherits: everyPropOf("input", "Base UI Input"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      resize: ["handle", "grows", "both", "fixed"],
      parts: ["plain", "footer", "toolbar"],
      state: ["default", "filled", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { resize: ["fixed"], parts: ["footer", "toolbar"] },
        why: "Without a handle and without growing, that is a Textarea in an Input Group.",
      },
      {
        when: { resize: ["both"], state: ["default"] },
        why: "Empty, one that grows looks like one that doesn't.",
      },
      {
        when: { resize: ["grows"], state: ["default"] },
        why: "Empty, one that grows looks like one that doesn't.",
      },
    ],
  },
  keyboard: [
    { keys: "Up / Down", action: "On the handle: one line less or more. With Shift, five." },
    { keys: "Page Up / Page Down", action: "On the handle: five lines less or more." },
    { keys: "Home / End", action: "On the handle: the fewest or the most lines." },
    { keys: "Enter", action: "On the handle: gives the height back, as a double click does." },
    { keys: "Escape", action: "While dragging: goes back to the height before." },
  ],
  accessibility:
    "Label it like Textarea. The handle comes after the text in the tab order. It is a separator with a value: screen readers say its name, how many lines there are, and the limits. Nothing needs dragging. Its target is 24 px high, though only a short line shows. It also works while the field is read-only or disabled, since it changes how much people see and not what is written.",
  motion:
    "The handle's line changes its colour over 150 ms, at once with reduced motion. The height follows by whole lines without an animation.",
  variables: [
    {
      name: "--glowyx-resizable-textarea-radius",
      type: "radius",
      default: "var(--glowyx-radius-field, calc(var(--radius) * 0.875))",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
