import type { Cause, CauseDiagramOwnProps, CauseGroup } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows = {
  problem: { type: "string", description: "What went wrong. The spine leads to it." },
  causes: {
    type: "CauseGroup[]",
    description:
      "The groups, by turns above and below the spine. More than six go on along a second one.",
  },
  label: {
    type: "string",
    default: "the problem",
    description: "Accessible name of the figure.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    description: "Makes the problem a heading of this level. Without it, it is a plain text.",
  },
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  layout: {
    type: '"auto" | "spine" | "list"',
    default: '"auto"',
    description:
      "auto is a list where the diagram is narrower than 44rem. spine scrolls sideways there.",
  },
  side: {
    type: '"end" | "start"',
    default: '"end"',
    description:
      "Where the problem stands. The end is the right, and the left on a right-to-left page.",
  },
  colorBy: {
    type: '"group" | "none"',
    default: '"group"',
    description: "A colour for each group, or none.",
  },
  markLabels: {
    type: "Partial<Record<CauseMark, string>>",
    default: '"Likely", "Confirmed", "Ruled out"',
    description: "The words of the marks, for another language.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the texts: 12, 14 or 16px.",
  },
  value: {
    type: "string | null",
    description:
      "The picked cause, by its id or else its text, when you hold it. With it or onValueChange each cause is a button.",
  },
  defaultValue: { type: "string | null", description: "The cause that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the cause that was picked, and with null when it is pressed again.",
  },
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<CauseDiagramOwnProps>;

const groupRows = {
  id: { type: "string", description: "Tells the groups apart." },
  label: { type: "string", description: "Its name." },
  items: {
    type: "(string | Cause)[]",
    description: "Its causes. A group without any is drawn too, as a place left to fill.",
  },
} satisfies PropDocs<CauseGroup>;

const causeRows = {
  id: {
    type: "string",
    default: "the label",
    description: "Names it in value. Two causes with one text need one each.",
  },
  label: { type: "string", description: "The cause, in a few words." },
  items: { type: "string[]", description: "What lies behind it, one step deeper." },
  mark: {
    type: '"likely" | "confirmed" | "ruled-out"',
    description: "A word beside it. A cause that is ruled out stays, struck through.",
  },
} satisfies PropDocs<Cause>;

export default {
  kind: "chart",
  id: "cause-diagram",
  title: "Cause Diagram",
  description: "A problem and its causes by group, along one spine.",
  category: "charts",
  keywords: ["fishbone", "ishikawa", "cause and effect", "root cause", "5 whys", "quality"],
  imports: ["CauseDiagram"],
  usage:
    'export function Late() {\n  return (\n    <CauseDiagram\n      problem="Orders arrive late"\n      causes={[\n        { id: "people", label: "People", items: ["New packers in training"] },\n        { id: "stock", label: "Stock", items: [{ label: "Counts are wrong", mark: "confirmed" }] },\n      ]}\n    />\n  );\n}',
  examples: [
    "cause-diagram-basic",
    "cause-diagram-marks",
    "cause-diagram-list",
    "cause-diagram-many",
  ],
  exampleTitles: { "cause-diagram-list": "As a list" },
  props: [
    { component: "CauseDiagram", rows, inherits: renderNote("figure") },
    { component: "CauseGroup", rows: groupRows },
    { component: "Cause", rows: causeRows },
  ],
  variants: {
    axes: {
      layout: ["spine", "list"],
      side: ["end", "start"],
      colorBy: ["group", "none"],
      mark: ["likely", "confirmed", "ruled-out"],
      size: ["sm", "md", "lg"],
    },
    except: [
      { when: { layout: ["list"], side: ["start"] }, why: "In a list the problem stands on top." },
    ],
  },
  notes: [
    {
      id: "how-many",
      title: "How many groups",
      text: "Four to six read best. From seven on they are shared out evenly over two spines or more that lead to the same problem, so eight are four and four. With an odd number a place stays free.",
    },
    {
      id: "marks",
      title: "After the check",
      text: "Give causes a `mark` once you know more. One that is ruled out stays in the diagram, struck through: whoever reads it later sees that somebody looked.",
    },
    layoutNote(
      "A Cause Diagram is as high as its texts need, and a list where it is narrower than 44rem.",
      "On a right-to-left page it mirrors, and the problem stands at the left.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next cause, where causes can be picked." },
    { keys: "Enter or Space", action: "Picks the cause, or lets go of it." },
  ],
  accessibility:
    "A figure named by the problem, with one nested list in it: the groups, their causes, and what lies behind them. Both layouts are the same list, and the bones are its borders, so nothing is read twice. Marks are words, never a colour alone. Causes that can be picked are toggle buttons. The diagram that scrolls sideways can be reached by Tab while it does.",
  motion: "Nothing moves.",
  variables: [
    {
      name: "--glowyx-cause-diagram-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the problem.",
      part: "cause-diagram-problem",
    },
    {
      name: "--glowyx-cause-diagram-problem-width",
      default: "9rem",
      description: "How wide the problem is, where the causes stand beside it.",
      part: "cause-diagram-problem",
    },
  ],
} as const satisfies Item;
