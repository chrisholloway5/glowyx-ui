import type { VennDiagramOwnProps, VennOverlap, VennSet } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const vennDiagramProps = {
  sets: {
    type: "readonly VennSet[]",
    description:
      "Two or three groups: { id, label, size?, color? }. size counts everything in the set, also what is in others. Of more than three the first three are drawn, and a line says so.",
  },
  overlaps: {
    type: "readonly VennOverlap[]",
    default: "[]",
    description:
      "What sets have in common: { sets, size?, label? }. size counts everything that is in all of them, also what is in the third. A pair that is left out, or has no size, shares nothing but what all three share.",
  },
  proportional: {
    type: "boolean",
    default: "true",
    description:
      "Whether areas are as large as the numbers. false draws equal circles that all overlap, for ideas in place of numbers.",
  },
  items: {
    type: "Record<string, readonly string[]>",
    description:
      'Words inside the parts, with proportional={false}, by the ids of their sets: { mail: ["Letters"], "mail&chat": ["Groups"] }. A list that doesn\'t fit is written as its count, and stands below.',
  },
  showValues: {
    type: '"count" | "share" | "none"',
    default: '"count"',
    description:
      "What is written in the parts. A number that doesn't fit stands outside, at the end of a line.",
  },
  legend: {
    type: "boolean",
    default: "false",
    description: "Whether the sets are also named above, with the dashes of their edges.",
  },
  value: {
    type: "string | null",
    description:
      'The picked part by the ids of its sets, such as "mail" for what is only in that one, or "mail&chat", when you hold it. With it, with defaultValue or with onValueChange, parts can be picked.',
  },
  defaultValue: { type: "string | null", description: "The part that is picked to begin with." },
  onValueChange: {
    type: "(value, part) => void",
    description:
      "Called with the picked part, and with null when it is pressed again. part has sets, label, size, text, share and items.",
  },
  partLabel: {
    type: "(labels, count) => string",
    default: '"Only Mail", "Mail and Chat", "Only Mail and Chat", "All three"',
    description:
      "Names a part from the labels of its sets. count is how many sets there are: in a picture of two, what both share isn't only in these two of three.",
  },
  ofAllLabel: {
    type: "string",
    default: '"{share} of all"',
    description: "A part's share of everything, in tooltip and slider.",
  },
  approximateLabel: {
    type: "string",
    default: '"Approximate: circles can\'t show all of these numbers exactly."',
    description: "Stands below when a part is drawn more than a tenth off its number.",
  },
  moreSetsLabel: {
    type: "string",
    default: '"Only the first three sets are drawn."',
    description: "Stands below when there are more than three sets.",
  },
  wrongLabel: {
    type: "string",
    default: '"{given} given, {used} drawn"',
    description:
      "In the table, for a number that can't be, such as an overlap larger than its set.",
  },
  largestLabel: {
    type: "string",
    default: '"{total} in all. Largest part: {part}, {value}."',
    description: "The summary for screen readers, with a place for {share} too.",
  },
  partHeader: { type: "string", default: '"Part"', description: "Header in the table." },
  countHeader: {
    type: "string",
    default: '"Count"',
    description: "What is counted, in tooltip and table, such as Customers.",
  },
  shareHeader: { type: "string", default: '"Share"', description: "Header in the table." },
  itemsHeader: { type: "string", default: '"Items"', description: "Header in the table." },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}", "Deselect {name}"',
    description: "The button below a diagram whose parts can be picked.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a part to select it"',
    description: "What stands there before a part was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, tells screen readers the total and the largest part.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At most 18, 26 or 36rem wide, and as high as the circles need.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<VennDiagramOwnProps>;

export default {
  kind: "chart",
  id: "venn-diagram",
  title: "Venn Diagram",
  description: "Two or three groups and what they have in common.",
  category: "charts",
  keywords: ["euler diagram", "overlap", "sets", "intersection", "in common"],
  imports: ["VennDiagram"],
  usage:
    'export function Customers() {\n  return (\n    <VennDiagram\n      sets={[\n        { id: "mail", label: "Mail", size: 165 },\n        { id: "chat", label: "Chat", size: 85 },\n      ]}\n      overlaps={[{ sets: ["mail", "chat"], size: 45 }]}\n      label="Customers of two products"\n    />\n  );\n}',
  examples: [
    "venn-diagram-basic",
    "venn-diagram-three",
    "venn-diagram-words",
    "venn-diagram-subset",
  ],
  picture: { example: "venn-diagram-words" },
  exampleTitles: {
    "venn-diagram-three": "Three sets",
    "venn-diagram-words": "Words in place of numbers",
    "venn-diagram-subset": "One set inside another",
  },
  props: [
    { component: "VennDiagram", rows: vennDiagramProps, inherits: renderNote("figure") },
    {
      component: "VennDiagram sets",
      rows: {
        id: {
          type: "string",
          description: 'What overlaps, items and value call it. Without a "&".',
        },
        label: { type: "string", description: "What people read." },
        size: { type: "number", description: "Everything in the set, also what is in others." },
        color: {
          type: "string",
          default: "the chart colours, in order",
          description: "Any CSS colour. Its edge has it, and a paler one fills the circle.",
        },
      } satisfies PropDocs<VennSet>,
    },
    {
      component: "VennDiagram overlaps",
      rows: {
        sets: { type: "readonly string[]", description: "The ids of two or three sets." },
        size: {
          type: "number",
          description: "How many are in all of them, with those that are in the third, too.",
        },
        label: { type: "string", description: "A name of its own for this part." },
      } satisfies PropDocs<VennOverlap>,
    },
  ],
  variants: {
    axes: {
      sets: ["2", "3"],
      proportional: ["yes", "no"],
      showValues: ["count", "share", "none"],
      size: ["sm", "md"],
      state: ["default", "selected", "empty"],
    },
    except: [
      { when: { state: ["empty"], sets: ["3"] }, why: "Without sets all look alike." },
      { when: { state: ["empty"], proportional: ["no"] }, why: "The same." },
      { when: { state: ["empty"], showValues: ["share", "none"] }, why: "The same." },
      { when: { state: ["empty"], size: ["sm"] }, why: "The same." },
    ],
  },
  notes: [
    {
      id: "sizes",
      title: "Which numbers to give",
      text: "Give what a question to a database answers: how many use Mail, how many use Chat, how many use both. Each number counts everything, and the diagram works out what is in one set alone. Numbers that can't be, such as an overlap larger than its set, are cut to what can, and the table names them.",
    },
    {
      id: "true-areas",
      title: "When circles can't be true",
      text: "The areas of one and two circles and of their overlap are exact. For three there are numbers that no three circles have. The diagram keeps every circle's area, moves the circles to where their parts come closest, and where a part is still more than a tenth off, a line below says that the picture is approximate. The numbers in it are always the given ones.",
    },
    {
      id: "more-than-three",
      title: "Four sets and more",
      text: "Four circles can't show all sixteen ways to overlap, and other shapes can't be read any more. The diagram draws the first three and says so. For more sets, a Bar List of the overlaps says more.",
    },
    layoutNote(
      "The circles fill the width up to what size allows. A set inside another lies inside its circle, and sets with nothing in common stand apart. Names stand outside, and where another circle is in the way a line leads to the right one. In a narrow place numbers without room move outside too, and one that finds no place is left to tooltip, slider and table.",
      "In a right-to-left page the circles keep their places.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the diagram, at the largest or the picked part, or at the one you left.",
    },
    { keys: "Arrow keys", action: "Go through the parts from the largest to the smallest." },
    { keys: "Home or End", action: "Moves to the largest or the smallest part." },
    { keys: "Enter or Space", action: "Picks the part, in a diagram whose parts can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The diagram is a figure named by label, and described by description or by its total and its largest part. The parts are one stop in the Tab order, a slider that says each by name with its count and share, such as Mail and Chat: 45, 22% of all. For screen readers a table follows with all of them. The circles have edges in different dashes, and their names stand beside them, so nothing depends on colour. Touch users tap a part; where parts can be picked, a second tap or the button below picks it.",
  motion:
    "The other parts fade over 150ms while one is pointed at, and at once for people who prefer reduced motion. Nothing else moves.",
  variables: [
    {
      name: "--glowyx-venn-diagram-width",
      default: "26rem",
      description: "How wide the circles get at most together.",
      part: "venn-diagram-room",
    },
  ],
} as const satisfies Item;
