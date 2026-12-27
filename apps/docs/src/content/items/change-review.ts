import type {
  ChangeReviewBarOwnProps,
  ChangeReviewChange,
  ChangeReviewLabels,
  ChangeReviewOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const review: PropDocs<ChangeReviewOwnProps> = {
  before: { type: "string", required: true, description: "The text as it is." },
  after: {
    type: "string",
    description: "The text as it would be with every change in it. Not needed with changes.",
  },
  changes: {
    type: "ChangeReviewChange[]",
    description:
      "The changes, if you have them: each with its place in before. One that doesn't fit the text, or lies over another, is left out. Default: what diffProse finds between the two texts.",
  },
  streaming: {
    type: "boolean",
    default: "false",
    description: "Whether more of after is to come. Until then it stands there without marks.",
  },
  decisions: {
    type: 'Record<string, "accepted" | "rejected">',
    description: "What was decided, by the id of the change. What isn't in it is open.",
  },
  defaultDecisions: {
    type: 'Record<string, "accepted" | "rejected">',
    description: "What is decided at first.",
  },
  onDecisionsChange: {
    type: "(decisions: ChangeReviewDecisions, details: { id: string | null }) => void",
    description:
      "Called with all decisions. id is the change that was decided, or null for all at once.",
  },
  onFinish: {
    type: "(text: string, details: { decisions: ChangeReviewDecisions; open: number }) => unknown",
    description:
      "Adds a button that hands on the text: before with what was accepted in it. What is still open counts as rejected. The button works for as long as a returned promise does.",
  },
  view: {
    type: '"inline" | "side" | "result"',
    default: '"inline"',
    description:
      "inline has both versions in one text, side has them beside each other where there is room, and result is the text as it would be now, without marks.",
  },
  defaultView: {
    type: '"inline" | "side" | "result"',
    default: '"inline"',
    description: "The view at first.",
  },
  onViewChange: {
    type: "(view: ChangeReviewView) => void",
    description: "Called when somebody chooses another view in the bar.",
  },
  granularity: {
    type: '"word" | "sentence" | "paragraph"',
    default: '"word"',
    description: "The smallest thing that changes.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the text, for where a word ends. Default the visitor's own.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Letters of 14 or 16px." },
  labels: {
    type: "Partial<ChangeReviewLabels>",
    description: "The words, for another language.",
  },
};

const change: PropDocs<ChangeReviewChange> = {
  id: { type: "string", required: true, description: "What decisions know it by." },
  before: {
    type: "string",
    required: true,
    description: "What stands there. Empty where something is only added.",
  },
  after: {
    type: "string",
    required: true,
    description: "What comes in its place. Empty where something is only taken away.",
  },
  start: {
    type: "number",
    required: true,
    description: "Where before begins, as an index in the text.",
  },
  note: {
    type: "ReactNode",
    description: "Why it was changed. It stands beside the tick and the cross.",
  },
};

const bar: PropDocs<ChangeReviewBarOwnProps> = {
  views: {
    type: "ChangeReviewView[]",
    default: "[]",
    description: 'The views that people can choose from, such as ["inline", "side", "result"].',
  },
  children: {
    type: "ReactNode",
    description:
      "More tools, such as a ToolbarButton that asks for another version. They stand before Done.",
  },
};

const labels: PropDocs<ChangeReviewLabels> = {
  change: {
    type: "(at: number, count: number, decision?: ChangeReviewDecision) => string",
    default: '"Change 2 of 5, accepted"',
    description: "Names a change. Without a decision it is open.",
  },
  accept: {
    type: "(at: number) => string",
    default: '"Accept change 2"',
    description: "The name of the tick.",
  },
  reject: {
    type: "(at: number) => string",
    default: '"Reject change 2"',
    description: "The name of the cross.",
  },
  removed: {
    type: "string",
    default: '"removed:"',
    description: "Read before the words that go.",
  },
  added: { type: "string", default: '"added:"', description: "Read before the words that come." },
  space: {
    type: "string",
    default: '"space"',
    description: "Read where no more than a space has changed.",
  },
  lineBreak: {
    type: "string",
    default: '"line break"',
    description: "Read where no more than a line break has changed.",
  },
  before: { type: "string", default: '"Before"', description: "Above the first column." },
  after: { type: "string", default: '"After"', description: "Above the second column." },
  bar: { type: "string", default: '"Changes"', description: "The name of the bar." },
  position: {
    type: "(at: number, count: number) => string",
    default: '"2 of 5"',
    description: 'Where people are. at is 0 while they look at none: "5 changes".',
  },
  open: {
    type: "(count: number) => string",
    default: '"3 open"',
    description: 'How many aren\'t decided. For 0 it is "All decided". It is also announced.',
  },
  previous: {
    type: "string",
    default: '"Previous change"',
    description: "The arrow that goes back.",
  },
  next: { type: "string", default: '"Next change"', description: "The arrow that goes on." },
  rejectAll: { type: "string", default: '"Reject all"', description: "Rejects what is open." },
  acceptAll: { type: "string", default: '"Accept all"', description: "Accepts what is open." },
  finish: {
    type: "string",
    default: '"Done"',
    description: "The button that hands on the text.",
  },
  none: {
    type: "string",
    default: '"No changes"',
    description: "In the bar when both texts are the same.",
  },
  writing: {
    type: "string",
    default: '"Still being written"',
    description: "In the bar while the text arrives.",
  },
  view: { type: "string", default: '"View"', description: "The name of the choice of a view." },
  views: {
    type: "Record<ChangeReviewView, string>",
    default: '{ inline: "In the text", side: "Side by side", result: "Result" }',
    description: "The names of the views.",
  },
};

export default {
  kind: "component",
  id: "change-review",
  title: "Change Review",
  description: "Shows what is to change in a text, to accept or reject piece by piece.",
  category: "ai",
  keywords: [
    "track changes",
    "suggestions",
    "accept",
    "reject",
    "redline",
    "text diff",
    "proofreading",
    "rewrite",
  ],
  imports: ["ChangeReview"],
  clientUsage: true,
  usage:
    "export function Proposal({ text, proposed, save }: { text: string; proposed: string; save: (text: string) => Promise<void> }) {\n  return <ChangeReview before={text} after={proposed} onFinish={save} />;\n}",
  examples: [
    "change-review-basic",
    "change-review-by-sentence",
    "change-review-side",
    "change-review-with-notes",
    "change-review-while-written",
  ],
  exampleTitles: {
    "change-review-basic": "A paragraph made shorter",
    "change-review-by-sentence": "A rewritten letter, by sentence",
    "change-review-side": "Before and after beside each other",
    "change-review-with-notes": "Why each thing was changed",
    "change-review-while-written": "Compared once it is written",
  },
  picture: { example: "change-review-basic", press: "Next change", after: 300 },
  notes: [
    {
      id: "result",
      title: "The text you get",
      text: "`onFinish` gets the first text with what was accepted in it, and the rest as it was, to the letter. What is still open counts as rejected, and `open` says how many those are, if you want to ask first. Until then every decision can be taken back: press the tick or the cross once more.",
    },
    {
      id: "changes",
      title: "Changes with a reason",
      text: "If a model says why it changes something, pass its `changes` instead of a second text. One whose `before` doesn't stand at its `start` is left out, so a wrong place can't spoil the text.",
      code: '<ChangeReview\n  before="The bridge was build in 1932."\n  changes={[\n    { id: "a", start: 15, before: "build", after: "built", note: "The past of build is built." },\n  ]}\n/>',
    },
    {
      id: "arriving",
      title: "While it is being written",
      text: "Half a text looks as if the other half had been taken away. So set `streaming` while more of `after` is to come: it grows without marks, and is compared once it is complete.",
    },
    {
      id: "granularity",
      title: "How much is one change",
      text: 'By word, changes in one sentence with no more than a word or two between them are one, because nobody can judge a sentence in shreds. After a rewrite `granularity="sentence"` is easier to read. Texts of more than some 20,000 words are compared by paragraph.',
    },
    {
      id: "on-its-own",
      title: "The comparison on its own",
      text: "`diffProse` gives the same changes without the component, and works on a server too. It knows the words of languages without spaces, such as Chinese and Thai. For code there is the Diff Viewer.",
      code: 'import { diffProse } from "glowyx-ui";\n\ndiffProse("We will decide.", "We decide.", { granularity: "word", locale: "en" });\n// [{ id: "1", before: "will ", after: "", start: 3 }]',
    },
  ],
  props: [
    { component: "ChangeReview", rows: review, inherits: partsNote },
    { component: "ChangeReviewChange", rows: change },
    {
      component: "ChangeReviewText",
      rows: { className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "ChangeReviewBar",
      rows: bar,
      inherits: {
        text: "Also takes every prop of",
        label: "Toolbar",
        href: "/docs/components/toolbar/",
      },
    },
    { component: "Labels", rows: labels },
  ],
  size: {
    limit: 5500,
    why: "It draws both versions in one text, in two columns and as the result, and brings the bar with the way from change to change.",
  },
  variants: {
    axes: {
      view: ["inline", "side", "result"],
      granularity: ["word", "sentence", "paragraph"],
      size: ["sm", "md"],
    },
  },
  keyboard: [
    { keys: "F7, Shift + F7", action: "Go to the next and to the previous change." },
    {
      keys: "Tab",
      action: "Goes to the tick and the cross of the current change, then to the bar.",
    },
    {
      keys: "Enter, Space",
      action:
        "Accept or reject, and go on to the next change that is open. On a button that is pressed they take the decision back.",
    },
    { keys: "Left, Right, Home, End", action: "Go from one button of the bar to another." },
  ],
  accessibility:
    "What goes and what comes are del and ins elements, with a hidden word before each, because most screen readers leave the elements out. Every change is a group with a tick and a cross that are named after it and read its words. Marks have a line as well as a colour. How many are still open is announced after each decision.",
} as const satisfies Item;
