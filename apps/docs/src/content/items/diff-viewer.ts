import type {
  DiffFileOwnProps,
  DiffNote,
  DiffStatsOwnProps,
  DiffViewerLabels,
  DiffViewerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

type Shared = Omit<DiffViewerOwnProps, "patch" | "viewed" | "defaultViewed" | "onViewedChange">;

const shared: PropDocs<Shared> = {
  before: { type: "string", default: '""', description: "The text from before." },
  after: { type: "string", default: '""', description: "The text as it is now." },
  title: {
    type: "string",
    description:
      "What the two texts are, such as the file's name. It stands in the header, which is only there with a title, and its ending says the language.",
  },
  layout: {
    type: '"split" | "unified" | "auto"',
    default: '"auto"',
    description:
      "Two sides or one column. auto is split from 56rem of its own width. Below 40rem split is one column, too: neither side would have room.",
  },
  words: {
    type: "boolean",
    default: "true",
    description: "Marks the words that changed in a line.",
  },
  context: {
    type: "number",
    default: "3",
    description: "How many equal lines show round a change. In prose all of them do.",
  },
  wrap: {
    type: "boolean",
    default: "false",
    description:
      "Lets long lines go on below. Without it they scroll sideways, both sides together.",
  },
  ignoreWhitespace: {
    type: "boolean",
    default: "false",
    description:
      "Takes lines for equal that differ only in spaces. It can't change a patch, which is made already.",
  },
  prose: {
    type: "boolean",
    default: "false",
    description:
      "For text that people read: one text without numbers, with struck and underlined words.",
  },
  language: {
    type: "string",
    default: "the title's ending",
    description: "What it is written in, such as tsx. One that isn't known stays without colours.",
  },
  highlight: {
    type: "(code: string, language?: string) => CodeToken[][]",
    default: "highlightCode",
    description:
      "Your own highlighter. It gets each side as a whole and gives the pieces of each line. A long file is coloured once it comes into sight.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The text: 12 or 13px. Prose is 14 or 16px.",
  },
  limit: {
    type: "number",
    default: "1500",
    description: "Above so many changed lines a file says how many there are, with a button.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description:
      "Shows a button that folds a file. It also folds with viewed: when that is ticked, or set by your app. It needs the header.",
  },
  notes: {
    type: "readonly DiffNote[]",
    description: "What stands below single lines, such as comments.",
  },
  onLineClick: {
    type: "(place: { side; line; file }, event) => void",
    description:
      "Makes the number of each line a button, for writing a comment or for a link to the line. side is before or after.",
  },
  labels: {
    type: "Partial<DiffViewerLabels>",
    description: "The words, for another language.",
  },
};

const viewer: PropDocs<DiffViewerOwnProps> = {
  ...shared,
  patch: {
    type: "string",
    description:
      "What changed in the unified form that version control prints, in place of before and after. It may hold many files.",
  },
  viewed: {
    type: "readonly string[]",
    description:
      "The names of the files that were viewed. With this, defaultViewed or onViewedChange each file has a tick for it.",
  },
  defaultViewed: {
    type: "readonly string[]",
    description: "The names of the files that were viewed at the start.",
  },
  onViewedChange: {
    type: "(viewed: string[]) => void",
    description: "Called with all names when a tick is set or taken away.",
  },
};

const file: PropDocs<DiffFileOwnProps> = {
  file: {
    type: "DiffPatchFile",
    description: "One file of a patch, as parsePatch gives it, in place of before and after.",
  },
  ...shared,
  title: { type: "string", default: "the file's name", description: "What stands in the header." },
  actions: {
    type: "ReactNode",
    description: "What stands at the end of the header, such as a menu.",
  },
  open: { type: "boolean", description: "Whether the lines show, for a collapsible one." },
  defaultOpen: {
    type: "boolean",
    default: "true, but for a viewed one",
    description: "Whether they do at the start.",
  },
  onOpenChange: { type: "(open: boolean) => void", description: "Called when it is folded." },
  viewed: { type: "boolean", description: "Whether the tick is set." },
  defaultViewed: { type: "boolean", description: "Whether it is at the start." },
  onViewedChange: {
    type: "(viewed: boolean) => void",
    description: "Called when the tick is set or taken away.",
  },
};

const note: PropDocs<DiffNote> = {
  line: {
    type: "number",
    description: "The number of the line, from 1. Required. A hidden line comes into sight for it.",
  },
  content: {
    type: "ReactNode",
    description: "What stands below the line. DiffComments is a card for it. Required.",
  },
  side: {
    type: '"before" | "after"',
    default: '"after"',
    description: "Which text the line is in.",
  },
  file: { type: "string", description: "The file's name, in a patch with several." },
};

const stats: PropDocs<DiffStatsOwnProps> = {
  added: { type: "number", description: "How many lines came. Required." },
  removed: { type: "number", description: "How many lines went. Required." },
  label: {
    type: "string",
    default: '"12 lines added, 3 removed"',
    description: "What a screen reader says.",
  },
};

const labels: PropDocs<DiffViewerLabels> = {
  changes: {
    type: "(file?: string) => string",
    default: '"Changes in days.ts"',
    description: "Names the table and the button that folds it.",
  },
  oldLine: { type: "string", default: '"Old line"', description: "The heading of a column." },
  newLine: { type: "string", default: '"New line"', description: "The heading of a column." },
  code: { type: "string", default: '"Code"', description: "The heading of the lines." },
  oldCode: { type: "string", default: '"Old code"', description: "The same on two sides." },
  newCode: { type: "string", default: '"New code"', description: "The same on two sides." },
  added: {
    type: "string",
    default: '"Added"',
    description: "Said before a line that came, and before such words in prose.",
  },
  removed: {
    type: "string",
    default: '"Removed"',
    description: "Said before a line that went, and before such words in prose.",
  },
  equal: { type: "string", default: '"No changes"', description: "Of two equal texts." },
  onlySpaces: {
    type: "string",
    default: '"Only spaces changed"',
    description: "With ignoreWhitespace, when nothing else did.",
  },
  reasons: {
    type: "Record<reason, string>",
    description:
      "Why a file of a patch has no lines: renamed, copied, binary, mode, empty or merge. Give all of them.",
  },
  lineEnds: {
    type: "(before: string, after: string) => string",
    default: '"The line ends changed from CRLF to LF"',
    description: "Shown above the lines.",
  },
  noNewline: {
    type: "string",
    default: '"No newline at the end"',
    description: "Shown behind a last line.",
  },
  tooMany: {
    type: "(changed: number) => string",
    default: '"1,742 changed lines"',
    description: "Of a file above the limit.",
  },
  showChanges: { type: "string", default: '"Show the changes"', description: "Its button." },
  hidden: {
    type: "(lines: number) => string",
    default: '"35 lines not shown"',
    description: "Between the parts of a patch.",
  },
  showHidden: {
    type: "(lines: number) => string",
    default: '"Show 35 hidden lines"',
    description: "The button that opens all of them.",
  },
  showAfter: {
    type: "(lines: number, line: number) => string",
    default: '"Show 20 lines after line 12"',
    description: "The button that opens some below.",
  },
  showBefore: {
    type: "(lines: number, line: number) => string",
    default: '"Show 20 lines before line 48"',
    description: "The button that opens some above.",
  },
  file: {
    type: "Record<change, string>",
    description: "The badge of a file: added, deleted, renamed and copied. Give all of them.",
  },
  viewed: { type: "string", default: '"Viewed"', description: "Beside the tick." },
  stats: {
    type: "(added: number, removed: number) => string",
    default: '"12 lines added, 3 removed"',
    description: "What a screen reader says of the figures.",
  },
  files: {
    type: "(files: number) => string",
    default: '"3 files changed"',
    description: "Above a patch with several files.",
  },
  change: {
    type: "(change: number, of: number) => string",
    default: '"Change 2 of 5"',
    description: "Names the first line of each change, which n and p lead to.",
  },
  line: {
    type: "(side, line: number) => string",
    default: '"New line 12"',
    description: "Names the button on a number, and a comment on a line that a patch leaves out.",
  },
};

export default {
  kind: "component",
  id: "diff-viewer",
  title: "Diff Viewer",
  description: "Shows what changed between two texts, side by side or in one column.",
  category: "data-display",
  keywords: [
    "diff",
    "compare",
    "code review",
    "patch",
    "side by side",
    "changes",
    "version history",
    "pull request",
  ],
  imports: ["DiffViewer"],
  usage: `export function Change({ before, after }: { before: string; after: string }) {
  return <DiffViewer before={before} after={after} title="settings.json" />;
}`,
  size: {
    limit: 8700,
    why: "Two layouts, of which a server sends both, and prose, a header with figures and a tick, hidden lines, comments, the keys and clean copying are all in the one component.",
  },
  examples: [
    "diff-viewer-basic",
    "diff-viewer-patch",
    "diff-viewer-notes",
    "diff-viewer-prose",
    "diff-viewer-long-file",
  ],
  exampleTitles: {
    "diff-viewer-basic": "Two versions of a file",
    "diff-viewer-patch": "Several files from version control",
    "diff-viewer-notes": "Comments on lines",
    "diff-viewer-prose": "Text that people read",
    "diff-viewer-long-file": "A long file, with wrapped lines",
  },
  notes: [
    {
      id: "patch",
      title: "Two texts or a patch",
      text: "With `before` and `after` it has every line, so hidden ones can be opened. A patch holds only the lines round a change: between them it says how many are missing. For a header of your own for each file, read the patch with `parsePatch` and draw a DiffFile for each.",
      code: "{parsePatch(patch).map((file) => (\n  <DiffFile key={file.file} file={file} actions={<FileMenu name={file.file} />} />\n))}",
    },
    {
      id: "width",
      title: "Two sides need room",
      text: "`layout` counts the width of the component, not of the window. A server doesn't know it, so it sends `auto` and `split` in both layouts and the style sheet shows the one that fits: nothing moves when the page wakes up. Say `unified` where there is only room for one column, and the page is half as long.",
    },
    {
      id: "line-ends",
      title: "Line ends and spaces",
      text: "Another kind of line end, CRLF or LF, is told in one line above the changes, and doesn't mark every line. A newline that is missing at the end is named behind the last line.",
    },
    {
      id: "large",
      title: "Very large changes",
      text: "A file with more than 1,500 changed lines is closed at first and says how many there are: `limit` sets another number. The texts are compared while the component is drawn. For texts of many thousand lines, compare them on your server with `diffLines`, and send only the hunks to a DiffFile.",
    },
  ],
  props: [
    { component: "DiffViewer", rows: viewer },
    { component: "DiffNote", rows: note },
    { component: "DiffFile", rows: file },
    { component: "DiffStats", rows: stats },
    {
      component: "DiffComments",
      rows: {
        className: { type: "string", description: "Added after its own classes." },
        render: {
          type: "ReactElement | function",
          description: "Another element in place of the div.",
        },
      },
    },
    { component: "DiffViewerLabels", rows: labels },
  ],
  variants: {
    axes: {
      layout: ["split", "unified", "prose"],
      size: ["sm", "md"],
      words: ["on", "off"],
      wrap: ["off", "on"],
      state: ["changed", "equal", "too-long"],
    },
    except: [
      {
        when: { layout: ["prose"], words: ["off"] },
        why: "Prose always marks its words.",
      },
      { when: { layout: ["prose"], wrap: ["on"] }, why: "Prose always wraps." },
      { when: { state: ["equal", "too-long"], words: ["off"] }, why: "No line shows." },
      { when: { state: ["equal", "too-long"], wrap: ["on"] }, why: "No line shows." },
      {
        when: { state: ["equal", "too-long"], layout: ["unified", "prose"] },
        why: "Without lines all layouts look the same.",
      },
      {
        when: { state: ["equal", "too-long"], size: ["sm"] },
        why: "The message has one size.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the buttons, to the first change, and to the box while it scrolls.",
    },
    { keys: "n, p", action: "To the next and the previous change, also in another file." },
    { keys: "Left, Right", action: "In the box, scrolls." },
    {
      keys: "Arrow up, Arrow down",
      action: "With onLineClick, to the number of the line above or below.",
    },
    { keys: "Arrow left, Arrow right", action: "On a number, to the same row on the other side." },
    { keys: "Enter, Space", action: "On a number, calls onLineClick." },
  ],
  accessibility:
    "A real table with a caption and column headers. Each line that changed begins with the hidden word Added or Removed, and shows a sign, so colour is never needed. The buttons for hidden lines say how many there are, and the focus goes to the first line that appears. Copying gives only the text: no numbers, no signs, and of two sides the one where the selection began. Forced colours keep the signs and underline the words. Code reads from left to right on any page, comments and prose in the direction of their own words.",
  motion: "Only the arrow of the fold button turns, over 150 ms, and not with reduced motion.",
  variables: [
    {
      name: "--glowyx-diff-viewer-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of the frame round a file.",
      part: "diff-file",
    },
  ],
} as const satisfies Item;
