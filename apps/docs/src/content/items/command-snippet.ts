import type { CommandSnippetOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<CommandSnippetOwnProps> = {
  command: {
    type: "string | readonly string[]",
    description: "The command. Several lines are a list of texts.",
  },
  commands: {
    type: "Record<string, string | readonly string[]>",
    description: "The same thing for several tools, by the names of their tabs.",
  },
  packages: {
    type: "string | readonly string[]",
    description: "Packages to add: writes the commands of npm, pnpm, yarn and bun.",
  },
  dev: {
    type: "boolean",
    default: "false",
    description: "Adds the packages for development only.",
  },
  run: {
    type: "string",
    description:
      "A package to run once without adding it, with its arguments: writes the same four commands.",
  },
  value: { type: "string", description: "The tab that is shown, when you control it." },
  defaultValue: {
    type: "string",
    default: "the first",
    description: "The tab that is shown at first, unless the reader has chosen one before.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the tab somebody chooses.",
  },
  syncKey: {
    type: "string | false",
    default: '"package-manager"',
    description:
      "Snippets with the same key switch together, and the choice is kept on the device. false leaves each to itself, which is the default when no tab is a package manager.",
  },
  prompt: {
    type: "string | false",
    default: '"$"',
    description: "Stands before each line and is never copied.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high a single line is: 32, 40 or 44px.",
  },
  surface: {
    type: '"card" | "muted" | "outline"',
    default: '"card"',
    description: "What it lies on.",
  },
  showCopyButton: {
    type: "boolean",
    default: "true",
    description: "Whether there is a button that copies.",
  },
  skipComments: {
    type: "boolean",
    default: "false",
    description: "Leaves lines that begin with # out of what is copied.",
  },
  label: {
    type: "string",
    default: '"Command"',
    description: "What the command is. Screen readers read it for the box around it.",
  },
  labels: {
    type: "Partial<CommandSnippetLabels>",
    description:
      "The words, for another language: copy is a function of the command, copied, notCopied and tabs are texts.",
  },
};

export default {
  kind: "component",
  id: "command-snippet",
  title: "Command Snippet",
  description: "One command to copy, with tabs for the ways to run it.",
  category: "data-display",
  keywords: [
    "install command",
    "npm install",
    "package manager tabs",
    "copy command",
    "terminal",
    "shell",
    "code snippet",
  ],
  imports: ["CommandSnippet"],
  usage: '<CommandSnippet packages="glowyx-ui" />',
  examples: [
    "command-snippet-basic",
    "command-snippet-package-managers",
    "command-snippet-several-lines",
    "command-snippet-systems",
  ],
  exampleTitles: {
    "command-snippet-basic": "One command",
    "command-snippet-package-managers": "Four ways to install",
    "command-snippet-several-lines": "Several lines in order",
    "command-snippet-systems": "Tabs of your own",
  },
  notes: [
    {
      id: "together",
      title: "Tabs that go together",
      text: "Whoever picks pnpm once sees pnpm in every snippet of your docs, and at the next visit too. The choice is kept in the browser's storage under `glowyx-package-manager`. The server draws the first tab, and the remembered one takes its place when the page has loaded, without a change of the box's size. Tabs of your own, such as operating systems, go together once you give them a `syncKey`.",
      code: '<CommandSnippet\n  syncKey="system"\n  commands={{ macOS: "brew install jq", Windows: "winget install jqlang.jq" }}\n/>',
    },
    {
      id: "prompt",
      title: "The prompt sign",
      text: "The `$` is drawn and is no part of the text, so it is copied neither by the button nor by hand. One press selects a whole line. For another shell pass its sign, such as `>`, or `false` for none.",
    },
  ],
  props: [{ component: "CommandSnippet", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      surface: ["card", "muted", "outline"],
      size: ["sm", "md", "lg"],
      tabs: ["none", "managers"],
      prompt: ["off", "on"],
    },
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Moves to the tabs, to a command that is longer than its box, and to the copy button.",
    },
    { keys: "Left and right arrow", action: "Switch the tab, or scroll a long command." },
    { keys: "Home, End", action: "Go to the first or the last tab." },
    { keys: "Enter, Space", action: "Copies the command." },
  ],
  accessibility:
    "The button is named after what it copies, Copy command: npm install glowyx-ui, and says Copied or Not copied. The prompt sign is hidden from screen readers. A command that is too long for its box can be reached by Tab and scrolled with the arrow keys, under the name in label.",
  variables: [
    {
      name: "--glowyx-command-snippet-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
