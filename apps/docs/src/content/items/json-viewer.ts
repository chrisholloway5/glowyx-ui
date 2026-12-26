import type { JsonViewerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<JsonViewerOwnProps> = {
  value: {
    type: "unknown",
    required: true,
    description:
      "Any value, or JSON as a text. Pass the text of an answer as it came, and long numbers keep their digits.",
  },
  label: {
    type: "string",
    required: true,
    description: "The name of the tree for screen readers, such as Response.",
  },
  defaultOpenDepth: {
    type: "number",
    default: "1",
    description:
      "How many levels are open at first: 0 none, 1 the whole, Infinity all of them, up to about 10,000 lines.",
  },
  expanded: {
    type: "readonly string[]",
    description: 'The places that are open, such as items[0]. The whole is ".".',
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description: "Called with all open places when one opens or closes, also through a search.",
  },
  rootName: {
    type: "string",
    description: "What the whole is called in its line, and at the start of each copied path.",
  },
  search: {
    type: "string",
    description: "What to look for, in keys and in values.",
  },
  defaultSearch: {
    type: "string",
    description: "What is looked for at first.",
  },
  onSearchChange: {
    type: "(search: string) => void",
    description: "Called when somebody types in the search of the toolbar.",
  },
  toolbar: {
    type: "boolean",
    default: "false",
    description: "A row above with a search, and buttons that open, close and copy everything.",
  },
  copy: {
    type: '"value" | "path" | "both" | "none"',
    default: '"both"',
    description:
      "What people can copy from a line. With both, the button and Ctrl+C take the value, and the menu of the line has the path too.",
  },
  maxStringLength: {
    type: "number",
    default: "200",
    description:
      "About so many characters of a longer text are shown, with its whole length. A press opens it.",
  },
  pageSize: {
    type: "number",
    default: "100",
    description: "A longer list opens in parts of so many entries.",
  },
  sortKeys: {
    type: "boolean",
    default: "false",
    description: "Puts the keys of every object in order. Lists stay as they are.",
  },
  quotes: {
    type: "boolean",
    default: "true",
    description:
      "Puts texts in quotes and writes a line break in them as \\n. Without quotes they are drawn as they are.",
  },
  renderValue: {
    type: "(value: unknown, path: string) => ReactNode | undefined",
    description:
      "Draws a value your own way, such as an address as a link. Give undefined for those that stay as they are.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Letters of 12 or 13 px.",
  },
  surface: {
    type: '"card" | "muted" | "plain"',
    default: '"card"',
    description: "What it stands on: a card of its own, a tint, or nothing.",
  },
  labels: {
    type: "Partial<JsonViewerLabels>",
    description: "All the words in it, to translate them.",
  },
};

export default {
  kind: "component",
  id: "json-viewer",
  title: "JSON Viewer",
  description: "Browses JSON as a tree that folds, searches and copies values or their paths.",
  category: "data-display",
  keywords: ["json tree", "object inspector", "api response", "payload", "debug", "data explorer"],
  imports: ["JsonViewer"],
  usage:
    'const order = { id: 1042, paid: true, items: [{ name: "Desk lamp", price: 49 }] };\n\nexport function Response() {\n  return <JsonViewer value={order} label="Response" defaultOpenDepth={2} />;\n}',
  size: {
    limit: 5800,
    why: "Reading JSON without losing a digit, the tree with its keys, the search with its steps, and copying from a line are all in the one component.",
  },
  examples: [
    "json-viewer-basic",
    "json-viewer-search",
    "json-viewer-own-values",
    "json-viewer-invalid",
  ],
  exampleTitles: {
    "json-viewer-basic": "An answer from a server",
    "json-viewer-search": "Finding a value",
    "json-viewer-own-values": "Links and colours",
    "json-viewer-invalid": "A text with a fault in it",
  },
  notes: [
    {
      id: "text-or-value",
      title: "Pass the text if you have it",
      text: "JSON.parse turns 123456789012345678 into 123456789012345680, and says nothing. Pass the text of the answer itself, and JSON Viewer reads it without changing a digit, on the page and in what is copied. A text that is no JSON is shown as it came, with a mark where it breaks. Any other value works as well: it also draws dates, maps, sets, functions, undefined, and an object that holds itself.",
      code: 'const text = await (await fetch("/api/orders/1042")).text();\n\n<JsonViewer value={text} label="Response" />',
    },
    {
      id: "large",
      title: "Large values",
      text: "A line is made when somebody opens what it stands in, and of more than 200 lines only those near the view are in the page. A long list opens in parts, named by their first and last place. Open all stops at about 10,000 lines, a search at 1,000 matches or after a million lines, and says so. It is 32rem high at most and then scrolls: pass another `max-h-` class for more or less. A text of five megabytes is read in a fraction of a second, but it is read where you draw it: load one that large only when somebody asks for it.",
    },
    {
      id: "paths",
      title: "Paths",
      text: 'A place is written as code would get at it: `items[0].name`, or `customer["e.mail"]` for a key that isn\'t a plain word. `expanded`, `renderValue` and a copied path all use it. Only a copied path begins with `rootName`.',
    },
    {
      id: "own-values",
      title: "Your own values",
      text: "What `renderValue` gives is for the eyes. The search and what is copied go by the value itself, so take a secret out of the value rather than only drawing dots over it. Make a link only of an address that begins with https://, as the example does, or that `safeUrl` lets through: one with javascript: in front would run in your page.",
    },
  ],
  props: [{ component: "JsonViewer", rows, inherits: renderNote("div") }],
  variants: {
    axes: {
      size: ["sm", "md"],
      surface: ["card", "muted", "plain"],
      toolbar: ["off", "on"],
      state: ["ready", "searching", "invalid"],
    },
    except: [
      {
        when: { toolbar: ["off"], state: ["searching"] },
        why: "The count and the steps from match to match are in the toolbar.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the tree, which is one stop, and on past it." },
    { keys: "Arrow up, Arrow down", action: "To the line above or below." },
    { keys: "Arrow right", action: "Opens the line, or goes to the first one in it." },
    { keys: "Arrow left", action: "Closes the line, or goes to the one it stands in." },
    { keys: "Home, End", action: "To the first and the last line." },
    { keys: "*", action: "Opens all lines beside this one." },
    { keys: "Enter", action: "Opens or closes the line, or a text that is cut." },
    { keys: "Letters", action: "To the next line whose key begins with them." },
    { keys: "Ctrl + C, Cmd + C", action: "Copies the value of the line, or its path." },
    {
      keys: "Enter, Shift + Enter",
      action: "In the search: to the next match and to the one before.",
    },
    { keys: "Arrow down", action: "In the search: into the tree, to the match." },
  ],
  accessibility:
    'A tree with one stop for Tab. Each line is called by what stands in it and by what that is: name: "Ana Silva", text. The colours tell that only to the eye. The search says how many matches there are and which line is the current one. Copying is announced. The copy button in a line isn\'t a stop of its own: Ctrl+C and the menu of the line do the same.',
  motion: "The arrow of a line turns. With reduced motion it is simply turned.",
  variables: [
    {
      name: "--glowyx-json-viewer-indent",
      default: "1rem",
      description: "How far each level stands in.",
      part: "json-viewer-row",
    },
    {
      name: "--glowyx-json-viewer-max-height",
      default: "32rem",
      description: "How high it gets before it scrolls.",
    },
    {
      name: "--glowyx-json-viewer-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corners of the card and of the tint.",
    },
  ],
} as const satisfies Item;
