import type { AdjacencyMatrixOwnProps, GraphLink, GraphNode } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { matrixKeyboard, matrixMotion, matrixRows } from "../shared/matrices.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const adjacencyMatrixProps = {
  nodes: {
    type: "readonly GraphNode[]",
    default: "those that links name",
    description: "The rows and the columns: { id, name?, group?, color? }.",
  },
  links: {
    type: "readonly GraphLink[]",
    description:
      "What connects them, by their ids: { source, target, value? }. Two links between the same nodes are added up, one without a value counts as 1, and one of 0 or less is none.",
  },
  directed: {
    type: "boolean",
    default: "true",
    description:
      "Whether a link goes one way, from its row to its column. Without a direction it fills both halves.",
  },
  order: {
    type: '"data" | "name" | "links" | "groups"',
    default: '"groups" where nodes have them, else "data"',
    description:
      "How rows and columns are ordered, when you hold it. links begins with the best connected node.",
  },
  defaultOrder: {
    type: '"data" | "name" | "links" | "groups"',
    description: "The order to begin with.",
  },
  onOrderChange: { type: "(order) => void", description: "Called with the order a reader chose." },
  orderSelect: {
    type: "boolean",
    default: "false",
    description: "Whether readers can choose the order above the matrix.",
  },
  colorBy: {
    type: '"value" | "group"',
    default: '"value" where links differ in value or nodes have no group, else "group"',
    description:
      "Shades by the value; or the colour of the group for links inside of it, and a grey for those between two groups. Without groups it is always value.",
  },
  scale: {
    type: "ColorScaleOptions",
    default: '{ type: "sequential", steps: 5, method: "equal" }',
    description:
      'How values turn into steps of colour. method "quantile" or "sqrt" helps where a few links are far above the others.',
  },
  showCycles: {
    type: "boolean",
    default: "false",
    description: "Rings the pairs that point at each other, in a matrix with a direction.",
  },
  legend: matrixRows.legend,
  value: {
    type: "string | null",
    description:
      'The picked link as "from>to", by the ids, when you hold it. Without a direction either order will do. With it, with defaultValue or with onValueChange, links can be picked.',
  },
  defaultValue: { type: "string | null", description: "The link that is picked to begin with." },
  onValueChange: {
    type: "(value, link) => void",
    description:
      "Called with the picked link, and with null when it is pressed again. link has source, target and value.",
  },
  orderLabel: { type: "string", default: '"Order"', description: "Names the menu of orders." },
  orderLabels: {
    type: "{ data, name, links, groups }",
    default: '"As given", "By name", "By links", "By group"',
    description: "What the orders are called in it. Those you leave out keep their words.",
  },
  pairLabel: {
    type: "string",
    default: '"{from} to {to}"',
    description:
      'What a link is called in the tooltip and on the button. Without a direction "{from} and {to}".',
  },
  linkLabel: {
    type: "string",
    default: '"{from} to {to}: {value}"',
    description: 'What the slider says of a link, such as "{from} uses {to}, {value} times".',
  },
  noLinkLabel: {
    type: "string",
    default: '"{from} to {to}: no link"',
    description: "What the slider says where there is none.",
  },
  linkedLabel: {
    type: "string",
    default: '"Linked"',
    description: "Stands for the value where links have none of their own.",
  },
  cyclesLabel: {
    type: "string",
    default: '"Linked both ways"',
    description: "Explains the rings below the matrix.",
  },
  betweenLabel: {
    type: "string",
    default: '"Between groups"',
    description: "Explains the colour of links from one group to another.",
  },
  directionLabel: {
    type: "string",
    default: '"From row to column"',
    description: "Says below the matrix which way links go.",
  },
  fromLabel: { type: "string", default: '"From"', description: "Header in the table." },
  toLabel: { type: "string", default: '"To"', description: "Header in the table." },
  valueLabel: { type: "string", default: '"Value"', description: "Header in the table." },
  countsLabel: {
    type: "string",
    default: '"Nodes: {nodes}. Links: {links}. Pairs linked both ways: {cycles}."',
    description: "The summary for screen readers. Without a direction the last sentence goes.",
  },
  actionText: matrixRows.actionText,
  hintLabel: {
    type: "string",
    default: '"Point at a link to select it"',
    description: "What stands there before a link was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, tells screen readers how many nodes and links there are.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Cells grow with the chart up to 18, 24 or 32 pixels, and past 18, 28 or 40rem of height the rows scroll below the names.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  noValueLabel: {
    type: "string",
    default: '"No link"',
    description: "What the tooltip says for a way without a link.",
  },
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<AdjacencyMatrixOwnProps>;

export default {
  kind: "chart",
  id: "adjacency-matrix",
  title: "Adjacency Matrix",
  description: "A dense network as a table: a filled cell where row and column are connected.",
  category: "charts",
  keywords: ["dependency matrix", "design structure matrix", "network", "graph", "dependencies"],
  imports: ["AdjacencyMatrix"],
  usage:
    'export function ServiceCalls() {\n  return (\n    <AdjacencyMatrix\n      links={[\n        { source: "Orders", target: "Billing", value: 18 },\n        { source: "Orders", target: "Mail", value: 7 },\n        { source: "Billing", target: "Mail", value: 12 },\n      ]}\n      label="Which service calls which"\n    />\n  );\n}',
  examples: [
    "adjacency-matrix-basic",
    "adjacency-matrix-cycles",
    "adjacency-matrix-ordered",
    "adjacency-matrix-large",
  ],
  exampleTitles: {
    "adjacency-matrix-cycles": "Pairs that need each other",
    "adjacency-matrix-ordered": "Readers choose the order",
    "adjacency-matrix-large": "Eighty nodes",
  },
  props: [
    { component: "AdjacencyMatrix", rows: adjacencyMatrixProps, inherits: renderNote("figure") },
    {
      component: "AdjacencyMatrix nodes",
      rows: {
        id: { type: "string", description: "What links call it. No other node has it." },
        name: { type: "string", default: "the id", description: "What people read." },
        group: { type: "string", description: "What it belongs to: a team, a layer." },
        value: { type: "number | null", description: "Not used by this chart." },
        color: {
          type: "string",
          default: "the chart colours, in order",
          description: "Any CSS colour. The first node of a group gives the group its colour.",
        },
      } satisfies PropDocs<GraphNode>,
    },
    {
      component: "AdjacencyMatrix links",
      rows: {
        source: { type: "string", description: "The id of the node it begins at: the row." },
        target: { type: "string", description: "The id of the node it ends at: the column." },
        value: { type: "number | null", default: "1", description: "How much goes along it." },
        label: { type: "string", description: "Handed on to onValueChange." },
      } satisfies PropDocs<GraphLink>,
    },
  ],
  variants: {
    axes: {
      order: ["groups", "data", "name", "links"],
      colorBy: ["value", "group"],
      directed: ["one way", "both ways"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["selected"], order: ["data", "name", "links"] },
        why: "The outline of a picked link is the same in any order.",
      },
      {
        when: { state: ["empty"], order: ["data", "name", "links"] },
        why: "Without nodes all look alike.",
      },
      { when: { state: ["empty"], colorBy: ["group"] }, why: "The same." },
      { when: { state: ["empty"], directed: ["both ways"] }, why: "The same." },
      { when: { state: ["empty"], size: ["sm", "lg"] }, why: "The same." },
    ],
  },
  notes: [
    {
      id: "matrix-or-network",
      title: "When lines become a knot",
      text: "Drawn with lines, a network of more than some thirty nodes with several links each can't be followed any more. In a matrix every link keeps a place of its own, and a hundred nodes stay readable. What a matrix doesn't show is a way over several nodes: for that lines are better.",
    },
    {
      id: "order",
      title: "The order decides what is seen",
      text: 'The same links look like noise in one order and like clear blocks in another. With `group` on the nodes, each group stands together, its block along the diagonal has a darker ground, and links outside of all blocks catch the eye. `order="links"` brings the busiest nodes to the top left corner. Let readers choose with `orderSelect`: the cursor stays on their pair.',
    },
    {
      id: "direction",
      title: "Which way to read it",
      text: "A row says what its node points at, and a column what points at it. An empty row above a full column is a node that everybody needs and that needs nobody. The diagonal, where a node meets itself, is darker. With `showCycles` pairs that point at each other have a ring, or one dark colour above 3,000 cells, where a ring has no room.",
    },
    layoutNote(
      "The cells share the width that the names leave, and are never narrower than 16 pixels: a larger matrix scrolls in both directions inside itself, and the names stay. Above 3,000 cells the chart draws one shape for each colour in place of an element for each cell. It is made for up to about 150 nodes.",
      "In a right-to-left page the columns run from the right, and the arrow keys follow them.",
    ),
    chartColoursNote,
  ],
  keyboard: matrixKeyboard(
    "link",
    "the first or the picked link",
    "Moves to the next or the previous link, over all that is empty.",
  ),
  accessibility:
    "The chart is a figure named by label, and described by description or by how many nodes and links there are. The cells are one stop in the Tab order, a slider that moves in both directions and says the link and the way back, such as Orders to Mail: 7. Mail to Orders: no link. For screen readers a table follows with every link, and without the empty pairs. The names of the active row and column light up. Pairs that point at each other are told by a ring and in words. Touch users tap a cell; where links can be picked, a second tap or the button below picks it. In forced colours every link has its value written, or a dot.",
  motion: matrixMotion,
  size: {
    limit: 3_100,
    why: "It puts the nodes in an order, marks pairs that need each other, and holds the links to pick with their words, in three sizes that scroll below their names.",
  },
  variables: [
    {
      name: "--glowyx-adjacency-matrix-height",
      default: "28rem",
      description: "How high the matrix gets before its rows scroll below the names.",
      part: "adjacency-matrix-matrix",
    },
  ],
} as const satisfies Item;
