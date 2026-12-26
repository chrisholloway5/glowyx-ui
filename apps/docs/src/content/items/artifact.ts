import type {
  ArtifactCardOwnProps,
  ArtifactContentOwnProps,
  ArtifactCopyOwnProps,
  ArtifactDownloadOwnProps,
  ArtifactOwnProps,
  ArtifactTabsOwnProps,
  ArtifactTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const status = '"pending" | "running" | "waiting" | "done" | "error" | "stopped"' as const;

const root: PropDocs<ArtifactOwnProps> = {
  title: { type: "string", required: true, description: "What it is called. It names the region." },
  kind: { type: "string", description: "What it is, in a word: “Document”, “Page”, “Table”." },
  status: {
    type: status,
    default: '"done"',
    description:
      "Where the latest version is. While it is running, a preview waits. After an error the version before it is shown.",
  },
  variant: {
    type: '"panel" | "card"',
    default: '"panel"',
    description: "Fills the height it gets and has a line at its start, or has a border all round.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How large the header and its buttons are.",
  },
  onClose: {
    type: "() => void",
    description:
      "Shows a cross and runs when it is pressed. The focus has gone back to the card by then.",
  },
  view: {
    type: "string | null",
    description:
      "The view that the reader has chosen, when you keep it. With null it follows the status.",
  },
  defaultView: {
    type: "string",
    default: '"preview"',
    description: "The view of what is finished, until the reader chooses one.",
  },
  writingView: {
    type: "string",
    default: '"source"',
    description: "The view of what is being written, until the reader chooses one.",
  },
  onViewChange: {
    type: "(view: string) => void",
    description: "Runs when the reader chooses a view.",
  },
  versions: {
    type: "number",
    default: "1",
    description: "How many versions there are, with the one that is being written.",
  },
  version: {
    type: "number | null",
    description:
      "The version on the screen, from 0, when you keep it. With null it is always the latest.",
  },
  onVersionChange: {
    type: "(version: number | null) => void",
    description: "Runs when the reader goes to another version, with null for the latest.",
  },
  onRestore: {
    type: "(version: number) => void",
    description: "Shows Restore above an older version. Add a copy of it as the latest one.",
  },
  onRetry: {
    type: "() => void",
    description: "Shows a button beside the note that a version broke off.",
  },
  labels: { type: "Partial<ArtifactLabels>", description: "The words, for another language." },
};

const title: PropDocs<ArtifactTitleOwnProps> = {
  level: { type: "2 | 3 | 4 | 5 | 6", default: "2", description: "The level of the heading." },
};

const tabs: PropDocs<ArtifactTabsOwnProps> = {
  label: {
    type: "string",
    default: '"View"',
    description: "The name of the tabs for screen readers.",
  },
};

const copy: PropDocs<ArtifactCopyOwnProps> = {
  text: {
    type: "(version: number) => string | Promise<string>",
    required: true,
    description: "The text of a version, which counts from 0.",
  },
};

const download: PropDocs<ArtifactDownloadOwnProps> = {
  file: {
    type: "(version: number) => Blob | string | object",
    required: true,
    description: "The content of a version, which counts from 0.",
  },
  fileName: {
    type: "string | ((version: number) => string)",
    required: true,
    description: "The name of the file, with its ending.",
  },
  label: {
    type: "string",
    default: '"Download"',
    description: "Its name, and the word of its tooltip.",
  },
};

const content: PropDocs<ArtifactContentOwnProps> = {
  value: {
    type: "string",
    description:
      "The view it belongs to. Without it, it is always there, for an artifact that has no tabs.",
  },
  live: {
    type: "boolean",
    description:
      "Shows it while it is being written and keeps its end in view. Without it a text says that it is still to come. Default: true, and false for the view “preview”.",
  },
  children: {
    type: "ReactNode | ((version: number) => ReactNode)",
    description: "The content, or a function that gets the version on the screen, from 0.",
  },
};

const card: PropDocs<ArtifactCardOwnProps> = {
  title: { type: "string", required: true, description: "What it is called." },
  kind: { type: "string", description: "What it is, in a word: “Document”, “Page”, “Table”." },
  status: { type: status, default: '"done"', description: "Where it is." },
  active: { type: "boolean", description: "Whether it is the one that is open." },
  lines: {
    type: "number",
    description: "How many lines have been written so far. Shown while it is being written.",
  },
  version: { type: "number", description: "Which version it is, from 1." },
  icon: { type: "ReactNode", description: "In place of the sheet of paper." },
  labels: { type: "Partial<ArtifactCardLabels>", description: "The words, for another language." },
};

const everyPropOf = (label: string, page: "tabs" | "message-actions" | "message-versions") => ({
  text: "Also takes every prop of",
  label,
  href: `/docs/components/${page}/`,
});

export default {
  kind: "component",
  id: "artifact",
  title: "Artifact",
  description: "A panel beside the chat for what the assistant made: preview, source, versions.",
  category: "ai",
  keywords: ["canvas", "side panel", "generated document", "code preview", "versions", "chat"],
  imports: ["Artifact", "ArtifactContent", "ArtifactHeader", "ArtifactTitle"],
  usage:
    '<Artifact title="Garden plan" kind="Document" variant="card">\n  <ArtifactHeader>\n    <ArtifactTitle />\n  </ArtifactHeader>\n  <ArtifactContent>Beans by the fence, peas behind them.</ArtifactContent>\n</Artifact>',
  examples: [
    "artifact-basic",
    "artifact-page",
    "artifact-versions",
    "artifact-cards",
    "artifact-in-a-drawer",
  ],
  exampleTitles: {
    "artifact-basic": "A document beside the chat",
    "artifact-page": "Preview and source",
    "artifact-versions": "An old version, and back",
    "artifact-cards": "The tile in the chat",
    "artifact-in-a-drawer": "On a phone",
  },
  notes: [
    {
      id: "writing",
      title: "While it is written",
      text: "Source follows its end, and Preview waits: half a page drawn twenty times a second flashes, and may run half a script. Afterwards Preview is shown, unless somebody has chosen a view. That choice holds for later versions too. A document without tabs is shown as it grows.",
    },
    {
      id: "versions",
      title: "Versions",
      text: "Count the one that is being written in `versions`. Whoever looks at the latest goes along with it. Whoever looks at an older one stays there, and a dot says that a new one has come. Content, copy and download are functions of the version on the screen, so nobody saves another one than they see.",
    },
    {
      id: "opening",
      title: "Opened by a press, or by itself",
      text: "After the press of an Artifact Card the focus goes to the title, and closing brings it back. One that the assistant opens leaves the focus where it is, and screen readers hear that it is there. With several artifacts give each its own `key`.",
    },
    {
      id: "place",
      title: "Where it stands",
      text: "That is up to your page: beside the chat, over it in a narrow window, or in a Drawer on a phone. Give it a height, so that its content scrolls and not the page.",
    },
    {
      id: "foreign-code",
      title: "Pages that a model wrote",
      text: "Show them in a Sandbox Preview, as in the example, and never as HTML of your own page: there a script could act as the person who is signed in.",
    },
  ],
  props: [
    { component: "Artifact", rows: root, inherits: everyPropOf("Tabs", "tabs") },
    {
      component: "ArtifactHeader",
      rows: { render: renderRow },
      inherits: renderNote("div"),
    },
    { component: "ArtifactTitle", rows: title, inherits: renderNote("div") },
    { component: "ArtifactTabs", rows: tabs, inherits: everyPropOf("TabsList", "tabs") },
    {
      component: "ArtifactTab",
      rows: {
        value: {
          type: "string",
          required: true,
          description: "The view it shows: the value of an ArtifactContent.",
        },
      },
      inherits: everyPropOf("TabsTrigger", "tabs"),
    },
    {
      component: "ArtifactActions",
      rows: {
        label: {
          type: "string",
          default: '"Actions"',
          description: "The name of the row for screen readers.",
        },
      },
      inherits: everyPropOf("MessageActions", "message-actions"),
    },
    {
      component: "ArtifactVersions",
      rows: {
        label: {
          type: "string",
          default: '"Versions"',
          description: "The name of the two buttons together.",
        },
      },
      inherits: everyPropOf("MessageVersions", "message-versions"),
    },
    {
      component: "ArtifactCopy",
      rows: copy,
      inherits: everyPropOf("MessageActionCopy", "message-actions"),
    },
    {
      component: "ArtifactDownload",
      rows: download,
      inherits: everyPropOf("MessageAction", "message-actions"),
    },
    {
      component: "ArtifactContent",
      rows: content,
      inherits: everyPropOf("TabsContent", "tabs"),
    },
    { component: "ArtifactCard", rows: card, inherits: renderNote("button") },
  ],
  variants: {
    axes: {
      variant: ["panel", "card"],
      status: ["running", "done", "error"],
      size: ["sm", "md"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the tabs, the actions, the cross and the content." },
    {
      keys: "Arrow Left or Arrow Right",
      action: "Goes from view to view, or from action to action.",
    },
    { keys: "Arrow Up or Arrow Down", action: "Scrolls the content that has the focus." },
  ],
  accessibility:
    "A region with its title as the name, and the views are tabs. A press on its card moves the focus to the title, and closing gives it back. One that opens by itself only says so. A version that breaks off is announced once. The lines that are being written aren't read out one by one.",
  motion:
    "Only the sign of a card that is being written turns. With reduced motion it stands still.",
  size: {
    limit: 4200,
    why: "It is a panel with views, versions, copy, download and focus, and the tile that opens it.",
  },
  variables: [
    {
      name: "--glowyx-artifact-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the card variant and of the tile.",
      part: ["artifact", "artifact-card"],
    },
    {
      name: "--glowyx-artifact-height",
      default: "36rem",
      description: "The most height of the card variant before its content scrolls.",
    },
  ],
} as const satisfies Item;
