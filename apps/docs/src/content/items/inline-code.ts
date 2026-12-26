import type { CodeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const codeProps: PropDocs<CodeOwnProps> = {
  variant: {
    type: '"soft" | "outline" | "plain"',
    default: '"soft"',
    description: "On a quiet surface, in a line of its own, or nothing but the font.",
  },
  tone: {
    type: '"default" | "primary" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "What it means. The default one takes the colour of the text around it, also that of a link.",
  },
  wrap: {
    type: '"anywhere" | "none"',
    default: '"anywhere"',
    description:
      "anywhere breaks a long path after its slashes, dots, underscores and dashes, and anywhere if it must. none keeps it on one line, however long.",
  },
};

export default {
  kind: "component",
  id: "inline-code",
  title: "Inline Code",
  description: "A name, value or command from code inside a sentence.",
  category: "typography",
  keywords: ["code", "monospace", "variable", "command", "path", "samp", "typography"],
  imports: ["Code"],
  usage:
    "export function Hint() {\n  return (\n    <p>\n      Run <Code>npm run build</Code> before you publish.\n    </p>\n  );\n}",
  examples: [
    "inline-code-in-text",
    "inline-code-in-a-heading",
    "inline-code-long-path",
    "inline-code-tones",
    "inline-code-to-copy",
  ],
  exampleTitles: {
    "inline-code-in-a-heading": "In a heading and a link",
    "inline-code-long-path": "A long path",
    "inline-code-to-copy": "An ID to copy",
  },
  notes: [
    {
      id: "size",
      title: "Size and lines",
      text: "It has 0.875 of the size around it, in a heading as well as in a caption, because letters of a code font look larger than others. The lines of a paragraph stay equally far apart, with or without code in them.",
    },
    {
      id: "breaking",
      title: "Where it breaks",
      text: "A word of up to 12 signs, such as `--save-dev`, goes to the next line whole. A longer one may break after a slash, a dot, an underscore or a dash, but not before the ending of a file's name. Nothing is added at such a place, so what people copy is what you wrote. Two spaces in a row stay two.",
    },
    {
      id: "elements",
      title: "Variables and answers",
      text: "HTML has elements of its own for a variable, `var`, and for what a program answers, `samp`. Pass them in `render`.",
      code: "<Code render={<samp />}>Permission denied</Code>",
    },
    {
      id: "neighbours",
      title: "Whole lines, and keys",
      text: "For lines of code take Code Block, for one command to copy Command Snippet, and for keys to press Kbd.",
    },
  ],
  props: [
    {
      component: "Code",
      rows: codeProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a code element. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["soft", "outline", "plain"],
      tone: ["default", "primary", "success", "warning", "error"],
    },
  },
  accessibility:
    'A code element. Most screen readers read its text and don\'t say that it is code, so let the words around it say what it is: "the command npm run build". It is left to right on every page, and translate="no" keeps a page translator from changing it. A tone is only a colour: say in words what it means. In forced colours the line around it stays.',
  variables: [
    {
      name: "--glowyx-inline-code-radius",
      type: "radius",
      default: "min(calc(var(--radius) / 2), 0.35em)",
      description: "The corner.",
    },
    {
      name: "--glowyx-inline-code-pad",
      default: "0.35em",
      description: "The space at the sides.",
    },
  ],
} as const satisfies Item;
