import type { CodeFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CodeFieldOwnProps> = {
  value: { type: "string", description: "The text, when you control it." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The text at the start, and after a reset of the form.",
  },
  onValueChange: { type: "(value: string) => void", description: "Runs at each change." },
  validate: {
    type: "(text: string) => { line, column?, message, code? }[]",
    description:
      "Finds what is wrong. Runs half a second after the last change and on leaving the field. While there is something, a form around it isn't sent.",
  },
  format: {
    type: "(text: string, tabSize: number) => string",
    description:
      "Tidies the text on leaving the field. It isn't called while validate finds something.",
  },
  highlight: {
    type: "(text: string) => ReactNode",
    description:
      "Colours the text. Give back every character, line ends too, and change only colours. Left out above 100,000 characters and for letters that join, such as Arabic.",
  },
  lineNumbers: { type: "boolean", default: "true", description: "Shows a number for each line." },
  tabSize: {
    type: "number",
    default: "2",
    description: "How many spaces Tab adds, and how wide a tab is.",
  },
  wrap: {
    type: "boolean",
    default: "false",
    description: "Breaks a long line instead of scrolling sideways.",
  },
  minRows: { type: "number", default: "5", description: "The height without text, in lines." },
  maxRows: {
    type: "number",
    default: "20",
    description: "The height from which it scrolls, in lines.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text: 12, 13 or 14px. On a phone it is 16px, or iOS would zoom in.",
  },
  variant: fieldVariantRow,
  hint: {
    type: "string",
    default: '"Tab indents while you write. Press Escape, then Tab to leave."',
    description:
      "How to leave the field by keys. Read after its name, and shown below it once Tab has indented.",
  },
  problemLabel: {
    type: "(problem) => string",
    description:
      'The text of a problem below the field. Default: "Line 4: a comma is missing". To translate the problems of jsonRules, go by problem.code.',
  },
  moreLabel: {
    type: "(count: number) => string",
    description: 'Stands below the first five problems. Default: "3 more".',
  },
  className: {
    type: "string",
    description: "Styles the whole: the frame and the messages below it.",
  },
};

export default {
  kind: "component",
  id: "code-field",
  title: "Code Field",
  description: "A field for JSON, CSS or a formula with line numbers, checks and tidy indents.",
  category: "forms",
  keywords: [
    "code editor",
    "json editor",
    "css editor",
    "formula",
    "line numbers",
    "monospace textarea",
    "syntax highlighting",
  ],
  size: {
    limit: 6400,
    why: "It draws its lines, moves indents, follows the caret, lists problems and has a JSON reader of its own.",
  },
  imports: ["CodeField", "Field", "FieldLabel", "jsonRules"],
  usageImports: [{ names: ["useState"], from: "react" }],
  usage:
    'export function SettingsField() {\n  const [text, setText] = useState("{}");\n  return (\n    <Field name="settings">\n      <FieldLabel>Settings</FieldLabel>\n      <CodeField {...jsonRules} value={text} onValueChange={setText} />\n    </Field>\n  );\n}',
  clientUsage: true,
  examples: ["code-field-json", "code-field-css", "code-field-formula", "code-field-read-only"],
  exampleTitles: {
    "code-field-json": "JSON with checks and tidying",
    "code-field-css": "Colours of your app",
    "code-field-formula": "A formula without numbers",
    "code-field-read-only": "Something to read and copy",
  },
  notes: [
    {
      id: "when-not",
      title: "A field, not an editor",
      text: "It is for up to a few hundred lines. Completion, folding and several carets need a real editor, such as CodeMirror or Monaco. To show code that nobody changes, take `CodeBlock`.",
    },
    {
      id: "json",
      title: "JSON",
      text: "`jsonRules` is a `validate` and a `format`. It finds the first thing that is wrong and says it in the same words in every browser. Tidying changes space only: a number with 20 digits stays as it was typed. For checks without tidying, leave `format` out.",
      code: "<CodeField validate={jsonRules.validate} />",
    },
    {
      id: "highlight",
      title: "Colours",
      text: "The coloured copy lies under the letters of the field, so both have to be of one width: no bold, no italics, no other size. Define the function outside of your component, or it runs again at each render.",
    },
  ],
  props: [
    {
      component: "CodeField",
      rows: ownProps,
      inherits: {
        text: "Every other prop, and ref, go to the textarea. See",
        label: "textarea on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/textarea",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      numbers: ["yes", "no"],
      wrap: ["no", "yes"],
      state: ["default", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["plain"], state: ["read-only"] },
        why: "Without a frame it is what a Code Block shows.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Adds an indent, to every line of a selection. Leaves the field while nothing has been typed or pressed in it.",
    },
    { keys: "Shift + Tab", action: "Takes an indent away." },
    { keys: "Escape, then Tab", action: "Leaves the field. Shift + Tab then goes back." },
    { keys: "Enter", action: "Begins a line with the indent of the last one." },
  ],
  accessibility:
    "It is a textarea with spelling off; the numbers and the coloured copy are hidden from screen readers. Tab lets people through who only come by, and indents once they have typed, moved the caret or pressed in the text. The way out from there is part of the description, and is shown below the field once Tab has indented. The first Escape doesn't close a dialog around it, the second does. Problems are text below the field and part of its description; the first one is read when it turns up. A press on one puts the caret there. The marks at the lines are for the eye.",
  motion: "The frame's border and ring change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-code-field-radius",
      type: "radius",
      default: "var(--glowyx-radius-field, calc(var(--radius) * 0.875))",
      description: "The corner.",
      part: "code-field-frame",
    },
  ],
} as const satisfies Item;
