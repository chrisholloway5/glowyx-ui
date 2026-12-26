import type { ArcDiagramOwnProps, ArcDiagramText } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const arcDiagramProps = {
  nodes: {
    type: "GraphNode[]",
    description:
      "The names, in their order: { id, name, group, value, color }, of which only id is needed. Without them they come from the links, in order of appearance.",
  },
  links: {
    type: "GraphLink[]",
    description:
      "Which of them belong together: { source, target, value }, by their ids. Links between the same two are one, and a link whose value is zero or less isn't drawn. An id that nodes doesn't have gets a place at the end.",
  },
  orientation: {
    type: '"horizontal" | "vertical" | "auto"',
    default: '"auto"',
    description:
      "The names in a row, or below each other and each on lines of its own. auto is a row, and turns in a place under 28rem.",
  },
  order: {
    type: '"data" | "links" | "group" | "close"',
    default: '"data"',
    description:
      "As in the data; the most linked first; group by group, in order of appearance; or so that linked names stand near each other.",
  },
  sides: {
    type: '"one" | "two"',
    default: '"one"',
    description:
      "With two, links that go forward along the row are above it, and those that go back below. In the vertical form they are on the right and on the left.",
  },
  sizeBy: {
    type: '"links" | "value" | "same"',
    default: '"links"',
    description: "What makes a dot larger: its number of links, the value of its node, or nothing.",
  },
  colorBy: {
    type: '"group" | "none"',
    default: '"group"',
    description:
      "Whether each group has a colour. A node's own color always counts, and the legend has it where a whole group shares it.",
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Names the groups above the diagram, where more than one has a colour.",
  },
  value: {
    type: "string | null",
    description:
      "The picked name, by its id, when you hold it. With it, with defaultValue or with onValueChange, a click, a tap or Enter picks a name, and a button below the diagram does the same.",
  },
  defaultValue: { type: "string | null", description: "The name that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the id that was picked, and with null when it is pressed again.",
  },
  text: {
    type: "Partial<ArcDiagramText>",
    description: "The words the diagram writes itself, for another language or your own subject.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers how many names and links there are, and who has the most.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Room for arcs of at most 6, 10 or 16rem, or on two sides 4, 7 or 11rem each. In the vertical form, rows of 1.25, 1.5 or 1.75rem.",
  },
  format: {
    ...chartBaseRows.format,
    description: 'With sizeBy="value", how the values in the tooltip and the table are written.',
  },
  locale: chartBaseRows.locale,
  indexLabel: {
    type: "string",
    default: '"Name"',
    description: "Header of the table's first column.",
  },
  noValueLabel: {
    ...chartBaseRows.noValueLabel,
    description: 'With sizeBy="value", stands for a value that is missing.',
  },
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
  animate: {
    type: '"change" | "enter" | "none"',
    default: '"change"',
    description:
      "Names glide to their places in another order; with enter the arcs also fade in once, when they are first seen.",
  },
} satisfies PropDocs<ArcDiagramOwnProps>;

const arcDiagramText = {
  links: {
    type: "string",
    default: '"Links"',
    description: "Before the number of a name's links, and the header of that column.",
  },
  linked: {
    type: "string",
    default: '"Linked with"',
    description: "Before the names it is linked with.",
  },
  to: {
    type: "string",
    default: '"To"',
    description: 'With sides="two", before the names its links go to.',
  },
  from: {
    type: "string",
    default: '"From"',
    description: 'With sides="two", before the names whose links come to it.',
  },
  group: { type: "string", default: '"Group"', description: "Before the name of its group." },
  value: {
    type: "string",
    default: '"Value"',
    description: 'Before its value, with sizeBy="value".',
  },
  more: {
    type: "string",
    default: '"{names} and {count} more"',
    description: "A list of more than twelve names.",
  },
  summary: {
    type: "string",
    default: '"{names} names, {links} links. {name} has the most: {most}."',
    description: "The summary for screen readers.",
  },
  unlinked: {
    type: "string",
    default: '"Names: {names}. No links."',
    description: "The same, where nothing is linked.",
  },
  select: {
    type: "string",
    default: '"Select {name}"',
    description: "The button below a diagram whose names can be picked.",
  },
  deselect: {
    type: "string",
    default: '"Deselect {name}"',
    description: "The same, on the picked name.",
  },
  choose: {
    type: "string",
    default: '"Point at a name to select it"',
    description: "Stands there before anybody was on a name.",
  },
} satisfies PropDocs<ArcDiagramText>;

export default {
  kind: "chart",
  id: "arc-diagram",
  title: "Arc Diagram",
  description: "A row of names with arcs between those that belong together.",
  category: "charts",
  keywords: ["network", "graph", "links", "relations", "references", "dependencies", "arcs"],
  imports: ["ArcDiagram"],
  usage:
    'export function Friends() {\n  return (\n    <ArcDiagram\n      links={[\n        { source: "Ada", target: "Bruno" },\n        { source: "Ada", target: "Dimitri" },\n        { source: "Bruno", target: "Celia" },\n        { source: "Celia", target: "Dimitri" },\n      ]}\n      label="Who knows whom"\n    />\n  );\n}',
  examples: ["arc-diagram-basic", "arc-diagram-two-sides", "arc-diagram-vertical"],
  props: [
    { component: "ArcDiagram", rows: arcDiagramProps, inherits: renderNote("figure") },
    { component: "ArcDiagram text", rows: arcDiagramText },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      order: ["data", "links", "group", "close"],
      sides: ["one", "two"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], orientation: ["vertical"] },
        why: "Without names there is only the text that says so.",
      },
      {
        when: { state: ["empty"], order: ["links", "group", "close"] },
        why: "Without names there is no order.",
      },
      { when: { state: ["empty"], sides: ["two"] }, why: "Without links there are no sides." },
      {
        when: { state: ["empty"], size: ["sm", "lg"] },
        why: "The text for no data has one size.",
      },
    ],
  },
  notes: [
    {
      id: "when",
      title: "When a row is better than a network",
      text: "An Arc Diagram suits things that have an order: chapters, versions, stations, the stages of a project. A network would throw that order away. Up to about 60 names can be read; beyond that the arcs run into each other.",
    },
    {
      id: "order",
      title: "The order decides what can be seen",
      text: 'With `order="data"` the row is the one you gave, which is right when it means something. Otherwise try `"close"`: it brings linked names near each other, so the arcs are short and groups show by themselves. It gives the same row each time, on a server and in a browser. Beyond 200 names it only makes a rough start.',
    },
    {
      id: "height",
      title: "Long links",
      text: "An arc is a half circle for as long as it has room. A wider one is flattened, and still passes over the narrower ones. So one long link doesn't make the diagram higher.",
    },
    {
      id: "names",
      title: "Names without room",
      text: "In a row, names never cover each other. Where they don't all fit, those with the most links stay, and another one shows when its dot is pointed at or reached by the arrow keys. In the vertical form every name shows, and long ones go on in a second line.",
    },
    layoutNote(
      "An Arc Diagram is as wide as its place. In a row its arcs take up to 10rem of height, or 6 and 16rem with `size`, and a height in `className` changes that. Below each other the names need the height of their rows, and the page scrolls.",
      "The row runs from left to right in a right-to-left page, too, so that it matches the arrow keys, while the legend, the tooltip and the table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the row, at its first name, the picked one, or the one you left.",
    },
    {
      keys: "Arrow Right or Arrow Up",
      action:
        "Moves to the next name. Where the names stand below each other, Arrow Down does, and Arrow Up goes back.",
    },
    { keys: "Arrow Left or Arrow Down", action: "Moves to the previous name." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the names." },
    { keys: "Home or End", action: "Moves to the first or the last name." },
    { keys: "Enter or Space", action: "Picks the name, where names can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The diagram is a figure named by label, and described by description or by a summary in words. Its row is one stop in the Tab order, a slider that goes from name to name and reads each with the names it is linked with. The names are a list, and a table for screen readers has each with its links. Lit arcs are thicker as well as coloured, and in forced colours they stand out by that and by the text colour. Touch users tap or slide along the row, and the page still scrolls.",
  motion:
    "When the order changes, names and arcs glide to their new places in 200 ms. With reduced motion and in a hidden tab they are there at once. The tooltip follows the pointer at once.",
} as const satisfies Item;
