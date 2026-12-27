import type {
  ResizableHandleOwnProps,
  ResizablePanelOwnProps,
  ResizablePanelsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const groupProps: PropDocs<ResizablePanelsOwnProps> = {
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "horizontal puts the panels beside each other, vertical above each other. A vertical group needs a height.",
  },
  defaultSizes: {
    type: "Record<string, PanelSize>",
    description:
      "The sizes at first, by the panels' ids, such as from your server. They win over each panel's defaultSize.",
  },
  sizes: {
    type: "Record<string, PanelSize>",
    description:
      "The sizes, when you hold them yourself. A panel that isn't in it has its first one.",
  },
  onSizesChange: {
    type: "(sizes: Record<string, PanelSize>) => void",
    description:
      "Called with the sizes of all panels, once a frame while a border is dragged and at every key.",
  },
  onSizesCommitted: {
    type: "(sizes: Record<string, PanelSize>) => void",
    description: "Called with the same at the end of a drag, and at every key. Save them here.",
  },
  saveAs: {
    type: "string",
    description:
      "A name to remember the sizes by, and which panels are closed, in this browser. The panels need ids.",
  },
  stackBelow: {
    type: '"sm" | "md" | "lg"',
    description:
      "Puts horizontal panels under each other, whole and without handles, where the group itself is narrower than 36, 44 or 56rem. By default never.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Keeps all borders where they are.",
  },
};

const panelProps: PropDocs<ResizablePanelOwnProps> = {
  id: {
    type: "string",
    description:
      "Its name in sizes, for saveAs and for useResizablePanels. The element gets an id of its own.",
  },
  defaultSize: {
    type: 'number | "30%" | "fill" | "2fr"',
    default: '"fill"',
    description:
      'How large it is at first. A number is px and stays so when the window grows. "30%" is a share of the group. "fill" takes what the others leave, and "2fr" twice as much of it as "1fr".',
  },
  minSize: {
    type: 'number | "30%"',
    default: "48",
    description: "How small it gets while it is open.",
  },
  maxSize: {
    type: 'number | "30%"',
    description: "How large it gets. By default no limit.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description:
      "Whether it closes: with Enter on a handle beside it, and when it is dragged below half its minSize.",
  },
  collapsedSize: {
    type: "number",
    default: "0",
    description:
      "How much of it stays when it is closed, in px, such as a strip of icons. At 0 what is in it can't be reached with Tab.",
  },
  open: { type: "boolean", description: "Whether it is open, when you hold that yourself." },
  defaultOpen: { type: "boolean", default: "true", description: "Whether it is open at first." },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when somebody closes or opens it. It keeps the size it had.",
  },
  label: {
    type: "string",
    default: "its id",
    description:
      "What it is called when more is in it than fits: it then scrolls and joins the Tab order.",
  },
};

const handleProps: PropDocs<ResizableHandleOwnProps> = {
  label: {
    type: "string",
    description: 'Required. What moving it does, such as "Resize the files".',
  },
  variant: {
    type: '"line" | "grip" | "gap"',
    default: '"line"',
    description:
      "line is a thin line, grip has something to take hold of in the middle, and gap leaves 8px between panels that are cards.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Keeps this border where it is.",
  },
  labels: {
    type: "Partial<ResizableHandleLabels>",
    description:
      "The words of its menu, for another language: smaller, larger, close, open and reset.",
  },
};

export default {
  kind: "component",
  id: "resizable-panels",
  title: "Resizable Panels",
  description: "Panes beside or above each other whose borders can be dragged or moved by keys.",
  category: "layout",
  keywords: ["split view", "splitter", "panes", "resize", "sidebar", "drag", "editor layout"],
  imports: ["ResizableHandle", "ResizablePanel", "ResizablePanels"],
  usage:
    'export function Workspace() {\n  return (\n    <ResizablePanels className="h-96">\n      <ResizablePanel id="files" defaultSize={240} minSize={160}>\n        Files\n      </ResizablePanel>\n      <ResizableHandle label="Resize the files" />\n      <ResizablePanel id="editor">Editor</ResizablePanel>\n    </ResizablePanels>\n  );\n}',
  examples: [
    "resizable-panels-basic",
    "resizable-panels-three-panes",
    "resizable-panels-vertical",
    "resizable-panels-folding",
    "resizable-panels-nested",
    "resizable-panels-remembered",
  ],
  exampleTitles: {
    "resizable-panels-three-panes": "Three panes, stacked where it is narrow",
    "resizable-panels-vertical": "Above each other",
    "resizable-panels-folding": "A panel that closes",
    "resizable-panels-nested": "Rows in columns, with cards",
    "resizable-panels-remembered": "Sizes that stay",
  },
  notes: [
    {
      id: "units",
      title: "Pixels, shares and the rest",
      text: 'Mix them as you like. A list of files wants the same width on every screen, so give it a number. Let at least one panel be `"fill"`: it takes what is left when the window changes. If none does, the last open one grows. When the window has no room for every `minSize`, the panels at the end get smaller first, and all get their sizes back with the room.',
    },
    {
      id: "height",
      title: "A height",
      text: "The group is as high as what it stands in. Where that has no height of its own, give the group one, such as `h-96`. A vertical group always needs it. Panels and handles have to be direct children of the group, or of a component that draws nothing around them.",
    },
    {
      id: "closing",
      title: "Closing a panel",
      text: "Hold `open` for a button outside the group. A button inside can take `collapse`, `expand` and `reset` from `useResizablePanels`. If the focus is in a panel that closes, it goes to the handle beside it. Panels that `stackBelow` has put under each other all show, closed or not, as there is no handle to open them. Leave the height to them there, by a height that begins with the wider screens: `sm:h-80`.",
      code: 'function CloseFiles() {\n  const { collapse } = useResizablePanels();\n  return <Button onClick={() => collapse("files")}>Close the files</Button>;\n}',
    },
    {
      id: "saved-sizes",
      title: "Sizes that stay",
      text: "`saveAs` keeps them in this browser, and the page moves to them as it starts. To have them in the server's HTML, save what `onSizesCommitted` gives you, in a cookie or with the person's account, and pass it as `defaultSizes`.",
    },
  ],
  props: [
    { component: "ResizablePanels", rows: groupProps, inherits: partsNote },
    { component: "ResizablePanel", rows: panelProps },
    { component: "ResizableHandle", rows: handleProps },
  ],
  size: {
    limit: 6_000,
    why: "Three parts that share what is measured, what is remembered and what is closed, with a menu on each handle for people who can't drag.",
  },
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      handle: ["line", "grip", "gap"],
      state: ["default", "collapsed", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to each handle, in the order of the panels." },
    {
      keys: "Arrow keys",
      action: "Move the border by 10px, with Shift by 50px. A closed panel opens, and none closes.",
    },
    { keys: "Home and End", action: "Make the panel before it as small or as large as it gets." },
    {
      keys: "Enter",
      action:
        "Closes or opens the collapsible panel beside the handle. Where both can close, it opens the closed one first, and else closes the one before the handle.",
    },
    { keys: "Escape", action: "During a drag: puts everything back." },
  ],
  accessibility:
    "A handle is a separator that takes the focus, with a name, the size of the panel before it in px as its value, and how far that can go. Nobody has to drag: a click or a tap on a handle opens a menu that makes the panel smaller or larger, closes and resets it, and a double click resets it at once. For a finger the handle is 25px wide, for a mouse 9px, so that a scrollbar beside it stays within reach.",
  motion: "The line of a handle lights up over 150 ms, and at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-resizable-panels-fill",
      type: "color",
      default: "var(--primary)",
      description: "The handle that is under the pointer or that is moved.",
      part: "resizable-handle",
    },
    {
      name: "--glowyx-resizable-panels-gap",
      default: "0.5rem",
      description: "The space between two panels whose handle stands in a gap.",
      part: "resizable-handle",
    },
  ],
} as const satisfies Item;
