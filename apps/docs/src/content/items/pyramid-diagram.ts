import type { PyramidDiagramLayer, PyramidDiagramOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pyramidDiagramProps = {
  layers: {
    type: "readonly PyramidDiagramLayer[]",
    description: "Three to seven layers, from the top. The list has them in this order too.",
  },
  heights: {
    type: '"equal" | "area"',
    default: '"area" with values, "equal" without',
    description:
      "Layers of one height, for ideas without numbers, or layers whose areas are their true shares.",
  },
  direction: {
    type: '"up" | "down"',
    default: '"up"',
    description:
      "Whether the tip is at the top or at the bottom. The first layer is always the top one.",
  },
  labels: {
    type: '"inside" | "side"',
    default: '"inside"',
    description:
      "Names on the layers that are wide and high enough and beside the others, or all beside the pyramid in one column.",
  },
  showValues: {
    type: '"value" | "share" | "none"',
    default: '"value"',
    description: "What follows a name, where layers have values.",
  },
  gap: { type: "number", default: "4", description: "The space between two layers, in pixels." },
  value: {
    type: "string | null",
    description:
      "The id of the picked layer, when you hold it. With it, with defaultValue or with onValueChange, the names are buttons.",
  },
  defaultValue: { type: "string | null", description: "The layer that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the id that was picked, and with null when it is pressed again.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "A pyramid of 12, 16 or 22rem across, and smaller in a narrower place. It gets higher where the names beside it need the room.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown when there are no layers.",
  },
  loading: chartBaseRows.loading,
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<PyramidDiagramOwnProps>;

const pyramidDiagramLayerProps = {
  id: { type: "string", description: "What tells the layer apart, and what onValueChange gets." },
  label: { type: "string", description: "Its name." },
  detail: { type: "string", description: "A sentence below the name." },
  value: {
    type: "number",
    description: "How much the layer holds. A negative number has no area.",
  },
} satisfies PropDocs<PyramidDiagramLayer>;

export default {
  kind: "chart",
  id: "pyramid-diagram",
  title: "Pyramid Diagram",
  description: "Layers that build on each other, from a broad base to a narrow top.",
  category: "charts",
  keywords: [
    "pyramid",
    "hierarchy",
    "layers",
    "levels",
    "triangle",
    "inverted pyramid",
    "testing pyramid",
  ],
  imports: ["PyramidDiagram"],
  usage:
    'export function Tests() {\n  return (\n    <PyramidDiagram\n      layers={[\n        { id: "e2e", label: "End to end" },\n        { id: "integration", label: "Integration" },\n        { id: "unit", label: "Unit", detail: "Many small ones." },\n      ]}\n      label="Kinds of tests"\n    />\n  );\n}',
  examples: [
    "pyramid-diagram-basic",
    "pyramid-diagram-area",
    "pyramid-diagram-down",
    "pyramid-diagram-selectable",
  ],
  props: [
    { component: "PyramidDiagram", rows: pyramidDiagramProps, inherits: renderNote("figure") },
    { component: "PyramidDiagramLayer", rows: pyramidDiagramLayerProps },
  ],
  variants: {
    axes: {
      heights: ["equal", "area"],
      direction: ["up", "down"],
      labels: ["inside", "side"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], heights: ["equal"] },
        why: "Without layers nothing has a height.",
      },
      { when: { state: ["empty"], direction: ["down"] }, why: "Without layers there is no tip." },
      {
        when: { state: ["empty"], labels: ["side"] },
        why: "Without layers there are no names to place.",
      },
      {
        when: { state: ["empty"], size: ["sm", "lg"] },
        why: "The words for no data have one size.",
      },
    ],
  },
  notes: [
    {
      id: "pyramid-or-other",
      title: "When another chart is better",
      text: "A pyramid says that layers rest on each other. For steps that lose people on the way use Funnel Chart, and for the ages of a population by sex use Mirror Bar Chart. More than seven layers, or numbers that people compare closely, read better as bars.",
    },
    {
      id: "true-areas",
      title: "Areas and heights",
      text: "In a pyramid of equal heights the lowest layer is many times larger than the top one, whatever its number. So with values the area of each layer is its share, and heights set to equal is for ideas without numbers. A layer of zero is still a line.",
    },
    layoutNote(
      "The names stand on the pyramid and beside it from a width of 28rem, or 36rem with size lg. In a narrower place, or with more text than fits, they are a numbered list below it, and the layers have the numbers.",
      "In a right-to-left page the names stand on the left of the pyramid.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next layer, in a diagram whose layers can be picked." },
    { keys: "Enter or Space", action: "Picks the layer, or lets go of it." },
  ],
  accessibility:
    "The diagram is a figure named by label. Its names, values and details are one ordered list in reading order from the top, wherever they stand, and the drawing is hidden from screen readers. Layers are apart by gaps and order, not only by colour, and have outlines in forced colours. Layers that can be picked have a toggle button each, at least 24 pixels high; a click on the layer does the same.",
  motion:
    "Nothing moves. Layers fade in 150 ms when another is picked, and at once with reduced motion.",
} as const satisfies Item;
