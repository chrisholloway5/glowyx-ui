import type {
  SequenceActor,
  SequenceDiagramOwnProps,
  SequenceDiagramText,
  SequenceGroup,
  SequenceMessage,
  SequenceNote,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows = {
  actors: {
    type: "SequenceActor[]",
    description: "Who takes part, from the start of the line to its end.",
  },
  steps: {
    type: "SequenceStep[]",
    description: "What happens, in order: messages, notes and groups of steps.",
  },
  label: { type: "string", description: "Accessible name of the figure." },
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  numbers: { type: "boolean", default: "true", description: "Numbers the messages." },
  activations: {
    type: "boolean",
    default: "true",
    description:
      "Draws a bar on the line of an actor from a call to its answer. One that never answers has a bar for as long as it sends.",
  },
  code: {
    type: "boolean",
    default: "false",
    description: "Writes the texts in the font for code.",
  },
  layout: {
    type: '"auto" | "columns" | "list"',
    default: '"auto"',
    description:
      "auto is a list where the diagram is narrower than 32rem. columns scrolls sideways there.",
  },
  active: {
    type: "number | null",
    description:
      "The number of the message that is lit, from 1, when you hold it. The others fade, it comes into view, and a screen reader hears it. With 0, null or a number too high none is lit.",
  },
  defaultActive: {
    type: "number | null",
    default: "null",
    description: "The message that is lit to begin with.",
  },
  onActiveChange: {
    type: "(active: number) => void",
    description:
      "Called with the number of a message that was pressed. With it each message is a button.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the texts: 12 or 14px.",
  },
  text: {
    type: "Partial<SequenceDiagramText>",
    description: "The words the diagram writes itself, for another language.",
  },
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<SequenceDiagramOwnProps>;

const actorRows = {
  id: { type: "string", description: "What the steps call it." },
  label: { type: "string", description: "Its name." },
  kind: {
    type: '"person" | "system" | "store"',
    description: "The picture on its card. Without one there is none.",
  },
} satisfies PropDocs<SequenceActor>;

const messageRows = {
  from: {
    type: "string",
    description: "The id of the one that sends. An actor that isn't listed is added at the end.",
  },
  to: { type: "string", description: "The id of the one that gets it. The same id is a loop." },
  text: { type: "string", description: "What is sent." },
  kind: {
    type: '"call" | "answer" | "async" | "lost"',
    default: '"call"',
    description:
      "A question that waits, its answer, one that nobody waits for, or one that never arrives.",
  },
  note: { type: "string", description: "A line in small under the text." },
} satisfies PropDocs<SequenceMessage>;

const noteRows = {
  note: { type: "string", description: "A remark between two messages." },
  over: {
    type: "string | string[]",
    description:
      "The actor it is about, or several: it then reaches from the first to the last. An empty list means all.",
  },
} satisfies PropDocs<SequenceNote>;

const groupRows = {
  group: {
    type: '"loop" | "if" | "parallel"',
    description: "Steps that repeat, that depend on something, or that happen at the same time.",
  },
  label: { type: "string", description: "How often, on what, or what for." },
  steps: { type: "SequenceStep[]", description: "The steps in it, which can be groups again." },
  else: { type: "SequenceStep[]", description: "What happens otherwise." },
  elseLabel: { type: "string", description: "When that is." },
} satisfies PropDocs<SequenceGroup>;

const textRows = {
  call: {
    type: "(from, to) => string",
    default: '"Browser to Server:"',
    description: "What stands before the text of a call, in the list and for screen readers.",
  },
  answer: {
    type: "(from, to) => string",
    default: '"Server answers Browser:"',
    description: "The same for an answer.",
  },
  async: {
    type: "(from, to) => string",
    default: '"Server tells Mail, without waiting:"',
    description: "The same for a message that nobody waits for.",
  },
  lost: {
    type: "(from, to) => string",
    default: '"Server to Mail, which never arrives:"',
    description: "The same for a message that is lost.",
  },
  self: {
    type: "(name) => string",
    default: '"Server to itself:"',
    description: "The same for a loop.",
  },
  note: {
    type: "(names) => string",
    default: '"Note on Browser, Server:"',
    description: "What stands before a note.",
  },
  loop: { type: "string", default: '"Repeat"', description: "The word on a loop's frame." },
  if: { type: "string", default: '"If"', description: "The word on a condition's frame." },
  else: { type: "string", default: '"Otherwise"', description: "The word on its second part." },
  parallel: {
    type: "string",
    default: '"At the same time"',
    description: "The word on the frame of steps that run side by side.",
  },
} satisfies PropDocs<SequenceDiagramText>;

export default {
  kind: "chart",
  id: "sequence-diagram",
  title: "Sequence Diagram",
  description: "Who sends what to whom, in order: a sign-in, a payment, an API call.",
  category: "charts",
  keywords: ["uml", "interaction", "api flow", "messages", "lifeline", "swimlane", "protocol"],
  imports: ["SequenceDiagram"],
  usage:
    'export function SignIn() {\n  return (\n    <SequenceDiagram\n      label="Signing in"\n      actors={[\n        { id: "browser", label: "Browser", kind: "person" },\n        { id: "server", label: "Server", kind: "system" },\n      ]}\n      steps={[\n        { from: "browser", to: "server", text: "Email and password" },\n        { from: "server", to: "browser", text: "Session cookie", kind: "answer" },\n      ]}\n    />\n  );\n}',
  examples: [
    "sequence-diagram-basic",
    "sequence-diagram-groups",
    "sequence-diagram-walk",
    "sequence-diagram-list",
  ],
  exampleTitles: {
    "sequence-diagram-walk": "Step by step",
    "sequence-diagram-list": "As a list",
  },
  props: [
    { component: "SequenceDiagram", rows, inherits: renderNote("figure") },
    { component: "SequenceActor", rows: actorRows },
    { component: "SequenceMessage", rows: messageRows },
    { component: "SequenceNote", rows: noteRows },
    { component: "SequenceGroup", rows: groupRows },
    { component: "SequenceDiagramText", rows: textRows },
  ],
  variants: {
    axes: {
      numbers: ["on", "off"],
      activations: ["on", "off"],
      layout: ["columns", "list"],
      kind: ["call", "answer", "async", "lost"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { layout: ["list"], activations: ["off"] },
        why: "A list has no life lines, and so no bars on them.",
      },
    ],
  },
  notes: [
    {
      id: "many-actors",
      title: "How many actors",
      text: "Up to six stand side by side from 32rem on, and long texts wrap. With more, or with long words in many of the gaps, the diagram scrolls sideways where its place is too narrow. Three to five are the easiest to follow.",
    },
    {
      id: "heads",
      title: "Heads that stay",
      text: "The actors stay at the top of the page while a long diagram scrolls by, below a bar of yours when `--glowyx-sticky-top` says how high that is. In a diagram that can scroll sideways, and in a parent with `overflow-hidden`, they scroll along.",
    },
    {
      id: "groups",
      title: "Groups",
      text: "A `loop`, an `if` or a `parallel` holds steps of its own, and groups in groups. An `if` may have an `else`. Bars go through both parts: with an answer in only one of them, the actor is still at work after the frame.",
    },
    layoutNote(
      "A Sequence Diagram is as high as its steps need, and a list where it is narrower than 32rem. Its columns are as wide as the texts between them.",
      "On a right-to-left page the first actor stands at the right, and the arrows turn with it.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next message, where messages can be pressed." },
    { keys: "Enter or Space", action: "Lights the message." },
  ],
  accessibility:
    "A figure named by label. Both layouts are the same ordered list, so a screen reader hears each message with its number, its two ends and its kind in words: 3, Server answers Browser: token. Groups are lists of their own with their label before them. Life lines, bars and arrows are hidden from it. The lit message has aria-current and is announced politely when it changes. The kinds differ by line and head, never by colour.",
  motion: "Nothing moves. A message that is lit out of sight is scrolled into view at once.",
  size: {
    limit: 3_100,
    why: "It is a diagram and a list in one, with notes, groups in groups, life lines and bars, and messages that can be lit.",
  },
  variables: [
    {
      name: "--glowyx-sequence-diagram-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a name, a note and a group.",
      part: [
        "sequence-diagram-actor",
        "sequence-diagram-note-text",
        "sequence-diagram-group",
        "sequence-diagram-frame-line",
        "sequence-diagram-group-label",
      ],
    },
    {
      name: "--glowyx-sequence-diagram-gap",
      default: "0.75rem",
      description: "The space between two steps, where the diagram is a list.",
      part: "sequence-diagram-steps",
    },
  ],
} as const satisfies Item;
