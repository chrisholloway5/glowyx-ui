import type {
  CodeBlockContentOwnProps,
  CodeBlockCopyOwnProps,
  CodeBlockLabels,
  CodeBlockOwnProps,
  CodeBlockTabsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const labelRows = [
  "copy",
  "copied",
  "notCopied",
  "wrap",
  "showAll(lines)",
  "showLess",
  "files",
  "markStart(tone)",
  "markEnd(tone)",
] satisfies readonly (keyof CodeBlockLabels | `${keyof CodeBlockLabels}(${string})`)[];

const lineProps = {
  language: {
    type: "CodeLanguage | string",
    description:
      "tsx, css, html, json, bash, python, sql, yaml, markdown or diff, by their usual short names too. Without it, or in another one, the lines have no colours.",
  },
  lineNumbers: {
    type: "boolean",
    default: "false",
    description: "Numbers the lines. The numbers aren't copied, by the button or by hand.",
  },
  startLine: { type: "number", default: "1", description: "The number of the first line." },
  markLines: {
    type: "string",
    description: "The lines to mark, by the numbers they have, startLine counted: 3,7-9.",
  },
  markTone: {
    type: '"neutral" | "added" | "removed" | "focus"',
    default: '"neutral"',
    description: "What the mark says. focus greys out the other lines.",
  },
  diff: {
    type: "boolean",
    default: "false",
    description:
      "Reads + and - at the start of a line as added and removed, and colours the rest in language.",
  },
  highlight: {
    type: "(code, language) => CodeToken[][] | ReactNode",
    default: "highlightCode",
    description:
      "Your own highlighter. It answers with the pieces of each line, or with elements, which have no numbers and marks of ours.",
  },
  maxLines: {
    type: "number",
    description:
      "Shows so many lines at first, and a button for the rest. Fewer than three hidden lines aren't worth a button.",
  },
  open: { type: "boolean", description: "Whether all lines show. Use with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether all lines show at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the button shows or hides the rest.",
  },
  wrap: {
    type: "boolean",
    description:
      "Whether long lines go on below, in place of scrolling. With wrapToggle, use it with onWrapChange.",
  },
  defaultWrap: {
    type: "boolean",
    default: "false",
    description: "Whether they do at the start.",
  },
  onWrapChange: {
    type: "(wrap: boolean) => void",
    description: "Called when the button wraps the lines or unwraps them.",
  },
  wrapToggle: {
    type: "boolean",
    default: "false",
    description: "Shows a button that wraps the lines.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 12px or 13px." },
  labels: {
    type: "Partial<CodeBlockLabels>",
    description: `Your own words: ${labelRows.join(", ")}. Those you leave out stay in English.`,
  },
} satisfies Partial<PropDocs<CodeBlockOwnProps>>;

const valueProps = {
  value: { type: "string", description: "The file that shows. Use with onValueChange." },
  defaultValue: {
    type: "string",
    default: "the first file",
    description: "The file that shows at the start.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the value of the file whose tab was chosen.",
  },
} satisfies Partial<PropDocs<CodeBlockOwnProps>>;

const blockProps: PropDocs<CodeBlockOwnProps> = {
  code: {
    type: "string",
    description:
      "The text. Copying gives just this. A line break at its very end isn't shown as an empty line.",
  },
  title: {
    type: "string",
    description:
      "The file's name, or another title. It stands above the lines and names the block.",
  },
  files: {
    type: "{ title, code, value?, language?, startLine?, markLines?, markTone?, diff? }[]",
    description:
      "Several files behind tabs, in place of code. value stands for title in the props below.",
  },
  ...valueProps,
  ...lineProps,
  copy: {
    type: "boolean",
    default: "true",
    description: "Shows a button that copies the code.",
  },
  surface: {
    type: '"card" | "muted" | "plain"',
    default: '"card"',
    description:
      "What is around it: a bordered card, a grey panel or nothing, for a box that you have already.",
  },
  label: {
    type: "string",
    default: 'title, or "Code, TypeScript"',
    description: "What the block is called, for screen readers.",
  },
  children: {
    type: "ReactNode",
    description: "Your own arrangement of the parts, in place of code and files.",
  },
};

const contentProps: PropDocs<CodeBlockContentOwnProps> = {
  code: { type: "string", description: "Required. The text." },
  label: {
    type: "string",
    default: '"Code, TypeScript"',
    description: "The name of the box while it scrolls. Give it the block's.",
  },
  copy: {
    type: "boolean",
    default: "false",
    description: "Shows a button in the corner that copies the code.",
  },
  ...lineProps,
};

const { language: _l, startLine: _s, markLines: _m, markTone: _t, diff: _d, ...shared } = lineProps;
const tabsProps: PropDocs<CodeBlockTabsOwnProps> = {
  files: { type: "CodeBlockFile[]", description: "Required. The files, as CodeBlock takes them." },
  ...valueProps,
  copy: {
    type: "boolean",
    default: "false",
    description: "Shows a button that copies the file.",
  },
  ...shared,
};

const copyProps: PropDocs<CodeBlockCopyOwnProps> = {
  code: { type: "string", description: "Required. The text that is copied, just as it is." },
  label: {
    type: "string",
    default: '"Copy code"',
    description: "What a press does: the button's name and the words of its tooltip.",
  },
};

export default {
  kind: "component",
  id: "code-block",
  title: "Code Block",
  description: "Shows code with colours, line numbers, marked lines and a copy button.",
  category: "data-display",
  keywords: [
    "syntax highlighting",
    "code snippet",
    "highlighter",
    "source code",
    "diff",
    "terminal command",
    "pre",
    "file tabs",
  ],
  imports: ["CodeBlock"],
  usage:
    'const code = `export const size = 12;`;\n\nexport function Snippet() {\n  return <CodeBlock code={code} language="ts" title="size.ts" />;\n}',
  examples: [
    "code-block-basic",
    "code-block-file-tabs",
    "code-block-marked-lines",
    "code-block-folded",
    "code-block-own-header",
    "code-block-own-highlighter",
  ],
  exampleTitles: {
    "code-block-basic": "A component",
    "code-block-file-tabs": "Several files",
    "code-block-marked-lines": "Lines that matter, and what changed",
    "code-block-folded": "A long file, folded",
    "code-block-own-header": "A header of your own",
    "code-block-own-highlighter": "Your own highlighter",
  },
  notes: [
    {
      id: "server",
      title: "On a server",
      text: "CodeBlock isn't a client component. In a server component the code is coloured on the server, and the highlighter isn't sent to the browser: only the parts that scroll, fold, copy and change tabs are. In a client component it all works too, and the highlighter comes along.",
    },
    {
      id: "highlighter",
      title: "Another highlighter",
      text: "`highlight` is called while the block is drawn, so it can't return a promise. If yours needs one, wait for it in your server component and pass a function that returns what came back. As pieces with a `kind`, the lines keep the colours, numbers and marks of this component. As elements, they look as your highlighter made them.",
      code: '// loadTokens is yours: a promise of { text, kind }[][]\nexport async function Snippet({ code }: { code: string }) {\n  const tokens = await loadTokens(code);\n  return <CodeBlock code={code} language="rust" highlight={() => tokens} />;\n}',
    },
    {
      id: "colours",
      title: "Your own colours",
      text: "The colours are mixed from your theme's. To choose them yourself, set `--code-keyword`, `--code-string`, `--code-comment`, `--code-number`, `--code-function`, `--code-type`, `--code-property`, `--code-tag` and `--code-punctuation` on the block or anything around it. Text needs 4.5:1 on the block, also on marked lines.",
      code: "pre {\n  --code-keyword: oklch(0.5 0.2 330);\n  --code-string: oklch(0.45 0.12 150);\n}",
      lang: "css",
    },
    {
      id: "prompt",
      title: "Commands for a terminal",
      text: "The button copies `code` as it is, with a `$` if there is one. Leave the sign out, or put the parts together and give CodeBlockCopy the command without it, as in A header of your own.",
    },
    {
      id: "same-choice",
      title: "One choice for a whole page",
      text: "Give several blocks files with the same `value`, such as npm and pnpm, and pass all of them one `value` and `onValueChange`: choosing a tab in one changes the others.",
    },
  ],
  props: [
    { component: "CodeBlock", rows: blockProps, inherits: partsNote },
    {
      component: "CodeBlockHeader",
      rows: { render: renderRow, className: classNameRow },
    },
    { component: "CodeBlockContent", rows: contentProps },
    {
      component: "CodeBlockTabs",
      rows: tabsProps,
      inherits: { text: "Also takes every prop of", label: "Base UI Tabs", href: baseUi("tabs") },
    },
    { component: "CodeBlockCopy", rows: copyProps },
  ],
  variants: {
    axes: {
      surface: ["card", "muted", "plain"],
      size: ["sm", "md"],
      lineNumbers: ["off", "on"],
      mark: ["none", "neutral", "added", "removed", "focus"],
      header: ["none", "title", "tabs"],
    },
    except: [
      {
        when: { header: ["tabs"], mark: ["neutral", "added", "removed", "focus"] },
        why: "A file behind a tab is marked in the same way.",
      },
      {
        when: { surface: ["plain"], header: ["title", "tabs"] },
        why: "Without a surface there is nothing for a header to stand on.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the tabs, the box while it scrolls, and the buttons." },
    { keys: "Left or Right", action: "In the box, scrolls. On the tabs, shows the next file." },
    { keys: "Home or End", action: "On the tabs, shows the first or the last file." },
    { keys: "Enter or Space", action: "Copies, wraps the lines or shows the rest." },
  ],
  accessibility:
    "A figure named by its title, or by its language. The box can be reached by Tab only while there is something to scroll, and has the same name. Marked lines begin and end with words for screen readers, such as “Added:” and “End of added lines”, which aren't copied. Line numbers aren't read. Copied or Not copied is said once, politely; when the browser refuses, the lines are selected, ready for Ctrl or Command with C. Lines out of focus lose their colours, but keep a contrast of 4.5:1. Code reads from left to right on any page.",
  motion:
    "Nothing moves but the tick of the copy button and the line under a tab, and neither with reduced motion.",
  size: {
    limit: 3_600,
    why: "It has files in tabs, marked lines, line numbers, wrapping and copying in one figure.",
  },
  variables: [
    {
      name: "--glowyx-code-block-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the frame.",
    },
  ],
} as const satisfies Item;
