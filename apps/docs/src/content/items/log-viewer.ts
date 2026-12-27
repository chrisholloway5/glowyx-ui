import type { LogViewerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<LogViewerOwnProps> = {
  lines: {
    type: "(LogEntry | string)[]",
    description: "Required. Entries, or lines of text that parseLogLine reads.",
  },
  label: { type: "string", description: "Required. Names the log." },
  follow: { type: "boolean", description: "Whether the end is kept in view, when you control it." },
  defaultFollow: {
    type: "boolean",
    default: "true",
    description: "Whether it starts at the end and follows.",
  },
  onFollowChange: {
    type: "(follow: boolean) => void",
    description:
      "Runs when the reader scrolls away, opens a line or comes back, and on Pause and Follow.",
  },
  levels: {
    type: '("debug" | "info" | "warn" | "error")[]',
    description: "The levels shown, when you control them. A line without a level is always shown.",
  },
  onLevelsChange: { type: "(levels: LogLevel[]) => void", description: "Runs when they change." },
  search: { type: "string", description: "What is searched for, when you control it." },
  onSearchChange: { type: "(search: string) => void", description: "Runs when it changes." },
  showTime: { type: "boolean", default: "true", description: "Shows the time of each line." },
  wrap: { type: "boolean", description: "Whether long lines wrap, when you control it." },
  defaultWrap: { type: "boolean", default: "false", description: "Whether they wrap at first." },
  onWrapChange: { type: "(wrap: boolean) => void", description: "Runs when the toolbar turns it." },
  ansi: {
    type: "boolean",
    default: "true",
    description: "Draws the colours and links of terminal codes.",
  },
  height: {
    type: "number | string",
    default: '"24rem"',
    description: 'The height of the box. "auto" is as tall as the lines.',
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the text." },
  surface: {
    type: '"theme" | "dark"',
    default: '"theme"',
    description: "Dark is dark in a light page too.",
  },
  live: { type: "boolean", default: "false", description: "Says new errors to screen readers." },
  dropped: { type: "number", description: "How many older lines your buffer dropped." },
  onLoadOlder: {
    type: "() => void | Promise<unknown>",
    description: "Adds a button that loads older lines.",
  },
  renderDetail: {
    type: "(entry: LogEntry) => ReactNode",
    description: "Adds a Details button to each line.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of times and counts." },
  timeZone: { type: "string", description: "The zone of the times. Default: the reader's." },
  labels: { type: "Partial<LogViewerLabels>", description: "Its words, for another language." },
  children: { type: "ReactNode", description: "A LogToolbar, or your own, above the log." },
};

export default {
  kind: "component",
  id: "log-viewer",
  title: "Log Viewer",
  description: "Reads long and live logs: follows the end, filters by level and searches.",
  category: "data-display",
  keywords: ["logs", "live tail", "console output", "ansi", "server log", "log search"],
  imports: ["LogViewer", "LogToolbar", "useLogBuffer"],
  clientUsage: true,
  usage:
    'export function ServerLog() {\n  const { lines, dropped } = useLogBuffer();\n\n  return (\n    <LogViewer label="Server log" lines={lines} dropped={dropped} live>\n      <LogToolbar />\n    </LogViewer>\n  );\n}',
  examples: ["log-viewer-live", "log-viewer-finished", "log-viewer-search", "log-viewer-details"],
  exampleTitles: {
    "log-viewer-live": "A live log",
    "log-viewer-finished": "A finished build, dark",
    "log-viewer-search": "Search and download",
    "log-viewer-details": "Older lines and details",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "The viewer fetches nothing. Read the stream yourself and hand each message to `push`: it shows them once a frame and keeps the last `limit`. It searches only the lines it has, and downloads those.",
    },
    {
      id: "parsing",
      title: "Lines as text",
      text: "`parseLogLine` reads a time, a level and a source at the start of a line, and JSON and logfmt with a message, behind which their other fields stand. What it doesn't know stays in the text. A time without a zone counts as the reader's. For other forms make the entries yourself.",
    },
    {
      id: "reading",
      title: "While somebody reads",
      text: "The log follows its end until the reader scrolls up, opens a line or goes to a hit. While text is marked it holds still too, and says how many lines wait. A copy has each line as one line of text, also those that aren't in the page and what is folded away. A line shows its time without the day: the whole moment is its title, and stands in the download.",
    },
    {
      id: "long",
      title: "Long logs",
      text: "Above 500 lines only those near the view are in the page, so the browser's own search finds only those. Use the search of the toolbar for the whole log: it counts up to 100 hits in one line. Only lines that changed are drawn again, as long as `labels` stays the same object.",
    },
  ],
  props: [
    {
      component: "LogViewer",
      rows: { ...ownProps, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      surface: ["theme", "dark"],
      text: ["plain", "wrapped", "untimed", "empty"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Through the toolbar to the log, then to the buttons of its lines." },
    { keys: "Up / Down / Page Up / Home", action: "Scroll the log. Going up stops following." },
    { keys: "End", action: "Goes to the newest line and follows again." },
    { keys: "Ctrl or Cmd + A", action: "Marks the whole log, and not the page round it." },
    { keys: "Enter in the search", action: "The next hit. With Shift the one before." },
  ],
  accessibility:
    "A region with your label that takes focus. It is not a live log, which would read every line: with `live` only new errors are said, at most once in five seconds. Levels are words in each line. The count of hits is said once, and each step says the line of its hit.",
  motion: "Going to a hit or to the end happens at once.",
} as const satisfies Item;
