import type {
  OrgChartLabels,
  OrgChartNodeOwnProps,
  OrgChartNodeState,
  OrgChartOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const chart: PropDocs<OrgChartOwnProps> = {
  label: { type: "string", description: "What the chart shows, for screen readers. Required." },
  nodes: {
    type: "readonly Node[]",
    description:
      "Those at the top, each with its children, or with getParentId everybody in one list. A TreeNode, which has id, label, children and data, needs none of the functions below.",
  },
  getId: {
    type: "(node: Node) => string | number",
    default: "node.id",
    description: "No two may have the same id. Only the first of them is shown.",
  },
  getChildren: {
    type: "(node: Node) => readonly Node[] | undefined",
    default: "node.children",
    description: "The team of somebody.",
  },
  getParentId: {
    type: "(node: Node) => string | number | null | undefined",
    description:
      "The id of the one above, for a list as a database gives it. Somebody without one, or whose lead isn't in the list, stands at the top.",
  },
  getLabel: { type: "(node: Node) => string", default: "node.label", description: "The name." },
  children: {
    type: "(node: Node, state: OrgChartNodeState) => ReactNode",
    description: "Draws a card. Default: an OrgChartNode with the name.",
  },
  layout: {
    type: '"auto" | "chart" | "list"',
    default: '"auto"',
    description:
      "chart puts teams side by side below the one who leads them, list stands everybody below each other. auto is a list in a box narrower than 48rem. On paper it is always a list.",
  },
  defaultOpenDepth: {
    type: "number",
    default: "2",
    description:
      "How many levels are open at first, also when the people come later than the chart.",
  },
  expanded: {
    type: "readonly string[]",
    description: "The ids of those whose team is shown, when you hold them.",
  },
  defaultExpanded: {
    type: "readonly string[] | true",
    description:
      "The ids of those whose team is shown at first, or true for all. Wins over defaultOpenDepth.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description: "Called when a team is opened or closed, and when focusId opens the way.",
  },
  focusId: {
    type: "string | null",
    description:
      "Somebody to show: opens all teams above, scrolls there and marks the way down to them.",
  },
  stackLeaves: {
    type: "boolean",
    default: "true",
    description:
      "Stands people without a team below each other, where they would make a chart very wide. Beside teams they come first.",
  },
  lines: {
    type: '"round" | "square"',
    default: '"round"',
    description: "The corners of the lines.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Cards 11, 13.75 or 16rem wide, with text and pictures to match.",
  },
  labels: { type: "Partial<OrgChartLabels>", description: "The words, for another language." },
};

const node: PropDocs<OrgChartNodeOwnProps> = {
  name: { type: "string", default: "the label of the node", description: "Who it is." },
  description: { type: "ReactNode", description: "Under the name: what somebody does, or where." },
  src: {
    type: "string",
    description:
      "The address of a picture. Without one, or until it is there, the initials stand in its place.",
  },
  media: {
    type: "ReactNode",
    description:
      "Something else in the picture's place, such as an IconTile for a team. null for nothing.",
  },
  note: { type: "ReactNode", description: "A line below, such as a second lead." },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    description: "A coloured bar at the start of the card, for the team it belongs to.",
  },
  vacant: {
    type: "boolean",
    default: "false",
    description: "A place that nobody has yet: the card has a dashed edge.",
  },
  href: {
    type: "string",
    description:
      "Makes the whole card a link. Only http, https, mailto and an address in your own site do.",
  },
  linkRender: {
    type: "ReactElement",
    description: "Your router's link, for a card with an href.",
  },
  onClick: {
    type: "(event: MouseEvent<HTMLElement>) => void",
    description: "Makes the whole card a button. With href, runs before the link.",
  },
};

const state: PropDocs<OrgChartNodeState> = {
  isOpen: { type: "boolean", description: "Whether the team below is shown." },
  isFocused: { type: "boolean", description: "Whether it is the one that focusId names." },
  level: { type: "number", description: "1 at the top." },
  count: { type: "number", description: "How many there are below, at all levels." },
};

const labels: PropDocs<OrgChartLabels> = {
  team: {
    type: "(name: string, count: number) => string",
    default: '"6 under Ana Silva"',
    description: "Names the button that opens a team. Keep the number in it, which stands on it.",
  },
  empty: {
    type: "string",
    default: '"Nobody here yet"',
    description: "In a chart without anybody.",
  },
};

export default {
  kind: "component",
  id: "org-chart",
  title: "Org Chart",
  description: "People and their teams as a tree of cards that opens level by level.",
  category: "data-display",
  keywords: [
    "organisation chart",
    "organigram",
    "hierarchy",
    "team structure",
    "reporting lines",
    "company",
    "tree",
    "employees",
  ],
  imports: ["OrgChart", "OrgChartNode"],
  usage: `"use client";

const people = [
  { id: 1, name: "Ana Silva", role: "Director", lead: null },
  { id: 2, name: "Tom Baker", role: "Design", lead: 1 },
  { id: 3, name: "Mei Tanaka", role: "Engineering", lead: 1 },
];

export function Company() {
  return (
    <OrgChart
      label="Company"
      nodes={people}
      getParentId={(person) => person.lead}
      getLabel={(person) => person.name}
    >
      {(person) => <OrgChartNode description={person.role} />}
    </OrgChart>
  );
}`,
  clientUsage: true,
  examples: ["org-chart-basic", "org-chart-find", "org-chart-teams", "org-chart-list"],
  exampleTitles: {
    "org-chart-basic": "A small company",
    "org-chart-find": "Finding somebody",
    "org-chart-teams": "Teams with a colour",
    "org-chart-list": "A list with links and an open place",
  },
  notes: [
    {
      id: "wide",
      title: "When it gets wide",
      text: 'Three things keep a chart from growing sideways: teams that are closed show only how many are in them, people without a team stand below each other, and in a box narrower than 48rem the chart is a list. What is still too wide scrolls in its own box, never the page, and begins with the one at the top in the middle. A team that opens leaves the button you pressed where it was. To look at a large chart from further away, put it with `layout="chart"` into a Pan Zoom with `actualSize`, a `minZoom` below 1 and the size of the chart.',
    },
    {
      id: "rows",
      title: "A list from a database",
      text: "Pass everybody in one list, with `getParentId`. Somebody whose lead isn't in the list starts a tree of their own at the top. Two who lead each other would never end: the first of them stands at the top, and the console says so in development. A person has one place in the chart. For somebody with a second lead, write it in the `note` of the card.",
    },
    {
      id: "focus",
      title: "Showing one person",
      text: "`focusId` opens every team above somebody, brings the card into sight and marks the way from the top. It moves no keyboard focus. If you hold `expanded`, take what `onExpandedChange` asks for, or the way stays closed. Side by side, the piece of the way between two teams is drawn in browsers that know CSS anchors; in others the cards and the lines down to them are marked.",
    },
    {
      id: "own-cards",
      title: "Cards of your own",
      text: "What the function returns can be any element. Leave 12px free at its lower edge, where the button with the number lies. Set `--glowyx-org-chart-card` for wider cards. Keep the function outside of your component, or in useCallback, when you show some hundred people and the page around the chart draws often.",
    },
  ],
  props: [
    { component: "OrgChart", rows: chart, inherits: renderNote("div") },
    { component: "OrgChartNode", rows: node, inherits: renderNote("div") },
    { component: "OrgChartNodeState", rows: state },
    { component: "OrgChartLabels", rows: labels },
  ],
  variables: [
    {
      name: "--glowyx-org-chart-card",
      default: "13.75rem",
      description: "How wide a card is in the chart. 11rem with sm and 16rem with lg.",
      part: "org-chart-card",
    },
    {
      name: "--glowyx-org-chart-line",
      default: "1.5px",
      description: "How thick the lines are.",
      part: "org-chart-item",
    },
  ],
  variants: {
    axes: {
      layout: ["chart", "list"],
      size: ["sm", "md", "lg"],
      lines: ["round", "square"],
      leaves: ["stacked", "side-by-side"],
      state: ["default", "focused", "closed"],
    },
    except: [
      {
        when: { layout: ["list"], leaves: ["side-by-side"] },
        why: "In a list everybody stands below each other.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the next card that can be pressed, and to the next button that opens a team.",
    },
    { keys: "Enter, Space", action: "Opens or closes the team, or presses the card." },
    {
      keys: "Arrow keys",
      action:
        "Scroll the chart while its box has the focus, which it takes only when it is too wide.",
    },
  ],
  accessibility:
    "Lists inside lists, so a screen reader says how many are in a team and how deep it is. The button of a team is named after the one who leads it, with the number, and says whether it is open. The one that focusId names is marked as the current one. The lines are decoration. The order of the list is the order on the screen, in both layouts.",
  motion:
    "The arrow of a team turns, and focusId glides to somebody. With reduced motion both happen at once.",
  size: {
    limit: 4100,
    why: "What is open, the way to somebody and the card with its picture, link and note stand in one file, as nobody uses one without the other.",
  },
} as const satisfies Item;
